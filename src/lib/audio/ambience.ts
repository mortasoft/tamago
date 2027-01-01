import type { Weather } from "../game/calendar";
import type { IslandId } from "../world/island-list";
import { cry, hiss, type Out, pick, rand, tone } from "./synth";

export interface Place {
  island: IslandId;
  weather: Weather;
  night: boolean;
  /** Cacas en el suelo: atraen moscas. */
  poops: number;
}

type Bed = "viento" | "olas" | "hojas" | "lluvia" | "vacio";

/** Fondos continuos: ruido filtrado que respira despacio. */
const BEDS: Record<Bed, { f: number; q: number; kind: BiquadFilterType; g: number; breath: number; depth: number }> = {
  viento: { f: 420, q: 0.9, kind: "bandpass", g: 0.09, breath: 0.07, depth: 0.6 },
  olas: { f: 620, q: 0.4, kind: "lowpass", g: 0.13, breath: 0.11, depth: 0.85 },
  hojas: { f: 2600, q: 0.5, kind: "bandpass", g: 0.022, breath: 0.13, depth: 0.7 },
  lluvia: { f: 3300, q: 0.35, kind: "bandpass", g: 0.075, breath: 0.05, depth: 0.15 },
  vacio: { f: 110, q: 1.2, kind: "lowpass", g: 0.16, breath: 0.04, depth: 0.5 },
};

export function bedLevels({ island, weather }: Place): Record<Bed, number> {
  const outdoors = island !== "luna" && island !== "guarderia" && island !== "casa";
  return {
    viento: { pradera: 0.35, playa: 0.35, bosque: 0.25, nieve: 1, luna: 0, guarderia: 0, casa: 0 }[island] * (weather === "nevada" || weather === "nubes" ? 1.5 : 1),
    olas: island === "playa" ? 1 : 0,
    hojas: island === "bosque" ? 1 : island === "pradera" ? 0.6 : 0,
    lluvia: outdoors && weather === "lluvia" ? 1 : 0,
    vacio: island === "luna" ? 1 : 0,
  };
}

/** Un pájaro cualquiera: unas notas con su propio dibujo. */
function bird(o: Out, t: number) {
  const f = rand(2200, 3800);
  const up = Math.random() < 0.5;
  const n = Math.floor(rand(2, 6));
  for (let i = 0; i < n; i += 1) tone(o, t + i * 0.13, { f: f * (up ? 1 : 1.25), to: f * (up ? 1.3 : 0.95), d: 0.08, g: 0.028, a: 0.015 });
}
const cricket = (o: Out, t: number) => {
  const f = rand(4100, 4700);
  for (let i = 0; i < 3; i += 1) tone(o, t + i * 0.055, { f, d: 0.04, g: 0.016, a: 0.012 });
};
const gull = (o: Out, t: number) => {
  for (let i = 0; i < 3; i += 1) cry(o, t + i * 0.38, { f: 950, bend: [0.9, 1.25, 0.85], d: 0.3, g: 0.022, mouth: [[1300, 2600], [1100, 2200]] });
};
const owl = (o: Out, t: number) => {
  for (const [at, d] of [[0, 0.2], [0.35, 0.16], [0.6, 0.55]]) tone(o, t + at, { f: 370, to: 340, d, g: 0.04, a: 0.06, hold: true });
};
const drip = (o: Out, t: number) => tone(o, t, { f: rand(900, 1600), to: 2400, d: 0.06, g: 0.035 });
const frog = (o: Out, t: number) => {
  for (let i = 0; i < 2; i += 1) cry(o, t + i * 0.26, { f: 150, bend: [1, 1.2], d: 0.16, g: 0.035, mouth: [[600, 1500], [800, 1700]], vib: [38, 0.2] });
};
const woodpecker = (o: Out, t: number) => {
  for (let i = 0; i < 8; i += 1) tone(o, t + i * 0.065, { f: 780, to: 600, d: 0.035, g: 0.03, type: "triangle" });
};
const chime = (o: Out, t: number) => {
  for (let i = 0; i < 3; i += 1) tone(o, t + i * rand(0.1, 0.3), { f: pick([1568, 1760, 2093, 2349, 2637]), d: 1.4, g: 0.016 });
};
const thunder = (o: Out, t: number) => {
  hiss(o, t, { f: 190, to: 60, kind: "lowpass", d: 3.2, g: 0.26, a: 0.25 });
  hiss(o, t + 0.5, { f: 120, kind: "lowpass", d: 2.4, g: 0.2, a: 0.4 });
};
/** Tictac de reloj, muy bajito. */
const clock = (o: Out, t: number) => {
  [0, 0.5].forEach((at, i) => tone(o, t + at, { f: i ? 1250 : 1500, d: 0.02, g: 0.012, type: "triangle" }));
};
const creak = (o: Out, t: number) => cry(o, t, { f: 120, bend: [1, 1.25, 1.1], d: 0.45, g: 0.015, a: 0.1, mouth: [[500, 1300], [700, 1600]], rough: 0.3 });
const radio = (o: Out, t: number) => {
  for (let i = 0; i < 4; i += 1) tone(o, t + i * 0.12, { f: pick([660, 880, 990, 1320]), d: 0.07, g: 0.014 });
};
const gust = (o: Out, t: number) => hiss(o, t, { f: 350, to: 950, d: 3.4, g: 0.06, a: 1.5, q: 2.2 });
export function fliesLevel({ poops }: Pick<Place, "poops">): number {
  if (poops <= 0) return 0;
  return Math.min(1, 0.55 + (poops - 1) * 0.22);
}

const buzz = (o: Out, t: number) => {
  const f = rand(195, 255);
  const d = rand(0.55, 1.15);
  tone(o, t, { f, to: f * rand(0.92, 1.14), d, g: 0.055, a: 0.12, type: "sawtooth", vib: [22, 0.05], lp: 1900 });
  cry(o, t, { f: f * 1.02, bend: [1, 1.09, 0.93, 1.06], d, g: 0.045, a: 0.12, mouth: [[750, 1550], [950, 1950]], vib: [19, 0.04] });
};

/** Ruidos sueltos y cada cuántos segundos aparecen de media. */
export function visitors({ island, weather, night, poops }: Place): Array<[number, (o: Out, t: number) => void]> {
  const list: Array<[number, (o: Out, t: number) => void]> = [];
  const wet = weather === "lluvia";
  if (island === "pradera") list.push(night ? [1.6, cricket] : [wet ? 14 : 4.5, bird]);
  if (island === "playa") list.push(night ? [3.5, cricket] : [11, gull]);
  if (island === "bosque") list.push(...((night ? [[2, cricket], [13, owl]] : [[6, bird], [19, woodpecker]]) as typeof list), [8, frog]);
  if (island === "nieve") list.push([9, gust], [12, chime]);
  if (island === "luna") list.push([9, chime], [17, radio]);
  if (island === "guarderia") list.push([13, chime]);
  if (island === "casa") list.push([1, clock], [21, creak]);
  if (wet) list.push([1.4, drip], [32, thunder]);
  if (weather === "aurora" || weather === "estrellas" || weather === "arcoiris") list.push([8, chime]);
  if (poops > 0) list.push([2.2 / Math.min(3, poops), buzz]);
  return list;
}

export class Ambience {
  private readonly beds = new Map<Bed, GainNode>();
  private readonly fliesGain: GainNode;

  constructor(private readonly out: Out) {
    const { ctx, noise, dest } = out;
    for (const [id, s] of Object.entries(BEDS) as Array<[Bed, (typeof BEDS)[Bed]]>) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = s.kind;
      filter.frequency.value = s.f;
      filter.Q.value = s.q;
      const breath = ctx.createGain();
      breath.gain.value = s.g * (1 - s.depth / 2);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = s.breath;
      depth.gain.value = (s.g * s.depth) / 2;
      lfo.connect(depth).connect(breath.gain);
      const level = ctx.createGain();
      level.gain.value = 0;
      src.connect(filter).connect(breath).connect(level).connect(dest);
      src.start(0, Math.random() * 2);
      lfo.start();
      this.beds.set(id, level);
    }

    // Zumbido continuo de las moscas cuando hay cacas en la isla.
    const flyFilter = ctx.createBiquadFilter();
    flyFilter.type = "bandpass";
    flyFilter.frequency.value = 1150;
    flyFilter.Q.value = 1.6;
    const flutter = ctx.createGain();
    flutter.gain.value = 0.7;
    const flutterLfo = ctx.createOscillator();
    const flutterDepth = ctx.createGain();
    flutterLfo.frequency.value = 4.5;
    flutterDepth.gain.value = 0.3;
    flutterLfo.connect(flutterDepth).connect(flutter.gain);
    this.fliesGain = ctx.createGain();
    this.fliesGain.gain.value = 0;
    for (const [freq, vibRate] of [[214, 22], [229, 18]] as const) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = freq;
      const vib = ctx.createOscillator();
      const vibDepth = ctx.createGain();
      vib.frequency.value = vibRate;
      vibDepth.gain.value = freq * 0.04;
      vib.connect(vibDepth).connect(osc.frequency);
      osc.connect(flyFilter);
      osc.start();
      vib.start();
    }
    flyFilter.connect(flutter).connect(this.fliesGain).connect(dest);
    flutterLfo.start();
  }

  settle(place: Place) {
    const levels = bedLevels(place);
    for (const [id, node] of this.beds) node.gain.setTargetAtTime(levels[id], this.out.ctx.currentTime, 0.8);
    this.fliesGain.gain.setTargetAtTime(0.042 * fliesLevel(place), this.out.ctx.currentTime, 0.25);
  }

  /** Se llama a menudo: cada visitante tiene su probabilidad según el tiempo pasado. */
  tick(place: Place, dt: number) {
    for (const [every, play] of visitors(place)) {
      if (Math.random() > dt / every) continue;
      const pan = this.out.ctx.createStereoPanner();
      pan.pan.value = rand(-0.8, 0.8);
      pan.connect(this.out.dest);
      play({ ...this.out, dest: pan }, this.out.ctx.currentTime + rand(0.02, 0.2));
    }
  }
}
