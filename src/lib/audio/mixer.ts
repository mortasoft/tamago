import { type Bar, composeBar, getTrack, type TrackId } from "./music";
import { DRUMS, hz, INSTRUMENTS, makeNoise, makeRoom, type Out } from "./synth";

export type Bus = "music" | "effects" | "ambience";

/** Volumen propio de cada mezcla y cuánto eco recibe. */
const BUSES: Record<Bus, { level: number; room: number }> = {
  music: { level: 0.3, room: 0.2 },
  effects: { level: 0.95, room: 0.14 },
  ambience: { level: 0.8, room: 0.12 },
};

export class Mixer {
  readonly noise: AudioBuffer;
  private readonly volumes = {} as Record<Bus, GainNode>;
  /** Atenuación pasajera: ventanas abiertas, escenas, sueño. */
  private readonly ducks = {} as Record<Bus, GainNode>;
  private readonly veil: BiquadFilterNode;
  readonly master: GainNode;

  constructor(readonly ctx: BaseAudioContext) {
    this.noise = makeNoise(ctx);
    this.master = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 10;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.2;
    this.master.connect(limiter).connect(ctx.destination);
    const room = ctx.createConvolver();
    room.buffer = makeRoom(ctx);
    room.connect(this.master);
    this.veil = ctx.createBiquadFilter();
    this.veil.frequency.value = 16000;
    for (const [id, { level, room: wet }] of Object.entries(BUSES) as Array<[Bus, (typeof BUSES)[Bus]]>) {
      const volume = ctx.createGain();
      volume.gain.value = level;
      const duck = ctx.createGain();
      const send = ctx.createGain();
      send.gain.value = wet;
      const last = id === "music" ? volume.connect(this.veil).connect(duck) : volume.connect(duck);
      last.connect(this.master);
      last.connect(send).connect(room);
      this.volumes[id] = volume;
      this.ducks[id] = duck;
    }
  }

  out(bus: Bus): Out {
    return { ctx: this.ctx, noise: this.noise, dest: this.volumes[bus] };
  }

  setVolume(bus: Bus, value: number) {
    // El oído es logarítmico: el cuadrado hace que el mando se sienta parejo.
    this.volumes[bus].gain.setTargetAtTime(BUSES[bus].level * value * value, this.ctx.currentTime, 0.05);
  }

  duck(bus: Bus, value: number, seconds = 0.35) {
    this.ducks[bus].gain.setTargetAtTime(value, this.ctx.currentTime, seconds);
  }

  /** Con una ventana delante la música suena como en la habitación de al lado. */
  muffle(on: boolean) {
    this.veil.frequency.setTargetAtTime(on ? 1100 : 16000, this.ctx.currentTime, 0.15);
  }
}

/** Toca una canción compás a compás hasta que se le pide parar. */
export class Player {
  private bar = 0;
  private next: number;
  private readonly gain: GainNode;
  private readonly out: Out;
  private readonly track: ReturnType<typeof getTrack>;

  constructor(out: Out, id: TrackId, night: boolean, start: number, fade = 1.2) {
    this.track = getTrack(id, night);
    this.gain = out.ctx.createGain();
    this.gain.gain.setValueAtTime(0.0001, start);
    this.gain.gain.linearRampToValueAtTime(1, start + fade);
    this.gain.connect(out.dest);
    this.out = { ...out, dest: this.gain };
    this.next = start;
  }

  /** Programa los compases que empiecen antes de `until`. */
  schedule(until: number) {
    const now = this.out.ctx.currentTime;
    // Si el navegador frenó el reloj, se retoma aquí en vez de amontonar notas.
    if (this.next < now) this.next = now + 0.05;
    while (this.next < until) {
      const bar = composeBar(this.track, this.bar);
      this.play(bar, this.next);
      this.next += bar.length;
      this.bar += 1;
    }
  }

  private play(bar: Bar, t: number) {
    for (const n of bar.notes) INSTRUMENTS[n.inst](this.out, t + n.at, hz(n.midi), n.d, n.g * 0.3);
    for (const h of bar.hits) DRUMS[h.drum](this.out, t + h.at, h.g * 0.3);
  }

  stop(seconds = 1.2) {
    const { currentTime } = this.out.ctx;
    this.gain.gain.cancelScheduledValues(currentTime);
    this.gain.gain.setTargetAtTime(0, currentTime, seconds / 4);
    window.setTimeout(() => this.gain.disconnect(), seconds * 1000 + 500);
  }
}
