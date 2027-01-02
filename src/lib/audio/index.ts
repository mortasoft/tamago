import type { Stage } from "../game/types";
import { Ambience, type Place } from "./ambience";
import { CUTSCENE, EFFECTS, type SoundEffect, type Vary } from "./effects";
import { type Bus, Mixer, Player } from "./mixer";
import type { TrackId } from "./music";
import { type Out, rand } from "./synth";
import type { TraitId } from "../game/personality";
import { croon, songLength, speak, type VoiceMood } from "./voices";

export type { SoundEffect } from "./effects";
export type { VoiceMood } from "./voices";
export type { Bus } from "./mixer";

export interface Soundscape extends Place {
  /** null: silencio para que hable la escena. */
  track: TrackId | null;
  asleep: boolean;
  /** Hay una ventana delante del mundo. */
  covered: boolean;
}

export interface PlayOptions extends Partial<Omit<Vary, "island">> {
  /** -1 izquierda, 1 derecha. */
  pan?: number;
}

export type Volumes = Record<Bus, number>;

const VOLUME_KEY = "tamago:volumen";
const SOUND_KEY = "tamago:sonido";

/** Última preferencia usada en este dispositivo: vale para antes de iniciar sesión. */
export function readSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "no";
  } catch {
    return true;
  }
}

export function rememberSoundOn(on: boolean) {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? "si" : "no");
  } catch {
    // Sin almacenamiento se pregunta de nuevo la próxima vez.
  }
}

export const DEFAULT_VOLUMES: Volumes = { music: 0.7, effects: 0.8, ambience: 0.7 };
const TICK = 200;
const AHEAD = 1.2;
/** Mismo sonido dos veces seguidas en menos de esto: se oye una. */
const GAP = 0.03;
const SOFT = new Set<SoundEffect>(["step", "land", "jump", "peck", "shake", "tap"]);

export function readVolumes(): Volumes {
  try {
    const saved = JSON.parse(window.localStorage.getItem(VOLUME_KEY) ?? "{}") as Partial<Volumes>;
    const valid = (bus: Bus) => {
      const value = saved[bus];
      return typeof value === "number" && value >= 0 && value <= 1 ? value : DEFAULT_VOLUMES[bus];
    };
    return { music: valid("music"), effects: valid("effects"), ambience: valid("ambience") };
  } catch {
    return DEFAULT_VOLUMES;
  }
}

/** Todo el sonido del juego. No existe hasta el primer toque: antes el navegador no deja sonar nada. */
class GameAudio {
  private ctx: AudioContext | null = null;
  private mixer: Mixer | null = null;
  private ambience: Ambience | null = null;
  private player: Player | null = null;
  private playing = "";
  private enabled = false;
  private scene: Soundscape | null = null;
  private lastTouch = 0;
  /** Hasta cuándo suena algo que el micrófono podría tomar por quien juega. Los pasos y golpecitos no cuentan. */
  soundedAt = -9999;
  private readonly last = new Map<string, number>();

  /** Se llama en cada gesto: crea el audio la primera vez y lo revive si el sistema lo cortó. */
  readonly unlock = () => {
    if (!this.enabled) return;
    this.lastTouch = performance.now();
    if (!this.ctx) {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = "playback";
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      try {
        this.ctx = new Ctx({ latencyHint: "interactive" });
        this.mixer = new Mixer(this.ctx);
        this.ambience = new Ambience(this.mixer.out("ambience"));
        this.setVolumes(readVolumes());
        this.applyScene();
        window.setInterval(this.tick, TICK);
      } catch {
        this.ctx = null;
        return;
      }
    }
    this.resume();
  };

  private resume() {
    if (this.ctx && this.ctx.state !== "running" && !document.hidden) void this.ctx.resume().catch(() => {});
  }

  setEnabled(on: boolean) {
    if (this.enabled === on) return;
    this.enabled = on;
    // Sin un toque previo no se crea nada: lo hará el primer gesto.
    if (on && (this.ctx || navigator.userActivation?.hasBeenActive)) this.unlock();
    else this.rest();
  }

  /** Pausa todo: sin sonido o con la app en segundo plano no se gasta batería. */
  readonly rest = () => {
    void this.ctx?.suspend().catch(() => {});
  };

  readonly wake = () => {
    if (this.enabled) this.resume();
  };

  setVolumes(volumes: Volumes) {
    for (const bus of Object.keys(volumes) as Bus[]) this.mixer?.setVolume(bus, volumes[bus]);
  }

  setScene(scene: Soundscape) {
    this.scene = scene;
    this.applyScene();
  }

  private applyScene() {
    const { scene, mixer, ambience, ctx } = this;
    if (!scene || !mixer || !ambience || !ctx) return;
    ambience.settle(scene);
    mixer.muffle(scene.covered && scene.track !== "juego");
    mixer.duck("music", scene.asleep ? 0.6 : scene.covered && scene.track !== "juego" ? 0.7 : 1);
    mixer.duck("ambience", scene.track === null ? 0.25 : scene.covered ? 0.35 : scene.asleep ? 0.5 : 1);
    const key = scene.track ? `${scene.track}:${scene.night}` : "";
    if (key === this.playing) return;
    this.playing = key;
    this.player?.stop(scene.track ? 1.2 : 0.6);
    this.player = scene.track ? new Player(mixer.out("music"), scene.track, scene.night, ctx.currentTime + (scene.track === "juego" ? 0.15 : 0.7)) : null;
  }

  private readonly tick = () => {
    const { ctx, scene } = this;
    if (!ctx || ctx.state !== "running" || !this.enabled) return;
    this.player?.schedule(ctx.currentTime + AHEAD);
    if (scene) this.ambience?.tick(scene, TICK / 1000);
  };

  /** Prepara la salida de un sonido suelto, o nada si ahora no debe sonar. */
  private channel(name: string, gap: number, pan = 0): { out: Out; t: number } | null {
    const { ctx, mixer } = this;
    if (!this.enabled || !ctx || !mixer || document.hidden) return null;
    // Con el audio aún dormido solo pasa lo que acaba de provocar un toque.
    if (ctx.state !== "running" && performance.now() - this.lastTouch > 800) return null;
    const t = ctx.currentTime;
    if (t - (this.last.get(name) ?? -9) < gap) return null;
    this.last.set(name, t);
    const out = mixer.out("effects");
    if (!pan) return { out, t: t + 0.005 };
    const node = ctx.createStereoPanner();
    node.pan.value = Math.max(-1, Math.min(1, pan));
    node.connect(out.dest);
    return { out: { ...out, dest: node }, t: t + 0.005 };
  }

  play(effect: SoundEffect, { pan, rate = 1, force = 1, length = 1 }: PlayOptions = {}) {
    if (CUTSCENE.has(effect) && this.ctx?.state !== "running") return;
    const ch = this.channel(effect, GAP, pan);
    if (!ch) return;
    // Un pelín distinto cada vez: así las repeticiones no cansan.
    if (!SOFT.has(effect)) this.soundedAt = performance.now();
    EFFECTS[effect](ch.out, ch.t, { rate: rate * rand(0.98, 1.02), force, length, island: this.scene?.island ?? "pradera" });
  }

  say(speciesId: string, stage: Stage, mood: VoiceMood, pan = 0) {
    const ch = this.channel(`voz:${speciesId}`, 0.45, pan);
    if (!ch) return;
    this.soundedAt = performance.now() + 400;
    speak(ch.out, ch.t, speciesId, stage, mood);
  }

  sing(speciesId: string, stage: Stage, trait: TraitId, skill: number, pan = 0) {
    const ch = this.channel(`canto:${speciesId}`, 0.45, pan);
    if (!ch) return;
    this.soundedAt = performance.now() + songLength(trait) * 1000;
    croon(ch.out, ch.t, speciesId, stage, trait, skill);
  }
}

const audio = new GameAudio();

export const playSound = (effect: SoundEffect, options?: PlayOptions) => audio.play(effect, options);
export const petVoice = (speciesId: string, stage: Stage, mood: VoiceMood, pan?: number) => audio.say(speciesId, stage, mood, pan);
export const petSong = (speciesId: string, stage: Stage, trait: TraitId, skill = 1, pan?: number) => audio.sing(speciesId, stage, trait, skill, pan);
/** Milisegundos desde el último sonido del propio juego. */
export const quietFor = () => performance.now() - audio.soundedAt;
export const setSoundEnabled = (on: boolean) => audio.setEnabled(on);
export const setSoundscape = (scene: Soundscape) => audio.setScene(scene);

export function saveVolumes(volumes: Volumes) {
  audio.setVolumes(volumes);
  try {
    window.localStorage.setItem(VOLUME_KEY, JSON.stringify(volumes));
  } catch {
    // Sin almacenamiento el cambio dura hasta recargar.
  }
}

/** Escucha los gestos que despiertan el audio y calla con la app oculta. */
export function listenForGestures(): () => void {
  const visibility = () => (document.hidden ? audio.rest() : audio.wake());
  const gestures = ["pointerdown", "pointerup", "touchstart", "touchend", "click", "keydown"] as const;
  gestures.forEach((g) => window.addEventListener(g, audio.unlock, true));
  document.addEventListener("visibilitychange", visibility);
  return () => {
    gestures.forEach((g) => window.removeEventListener(g, audio.unlock, true));
    document.removeEventListener("visibilitychange", visibility);
    audio.rest();
  };
}
