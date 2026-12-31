import { BEATS } from "../world/death-timing";
import { CHARGE, MORPH, swapTimes } from "../world/evolution-timing";
import type { IslandId } from "../world/island-list";
import { cry, hiss, hz, INSTRUMENTS, type Out, phrase, rand, tone } from "./synth";

export interface Vary {
  /** Multiplica el tono. */
  rate: number;
  /** 0 a 1: cuánta fuerza lleva el golpe. */
  force: number;
  /** Duración en segundos, en los sonidos que la admiten. */
  length: number;
  island: IslandId;
}

type Recipe = (o: Out, t: number, v: Vary) => void;

const splash = (o: Out, t: number, g: number) => {
  hiss(o, t, { f: 900, to: 2600, d: 0.32, g, q: 0.7, a: 0.02 });
  for (let i = 0; i < 4; i += 1) bubble(o, t + 0.08 + i * 0.06, g * 0.5);
};
const bubble = (o: Out, t: number, g: number, f = rand(380, 900)) => tone(o, t, { f, to: f * 2.1, d: 0.07, g, a: 0.012 });
const twinkle = (o: Out, t: number, g: number, count: number, gap = 0.05, from = 84) => {
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  for (let i = 0; i < count; i += 1) INSTRUMENTS.campana(o, t + i * gap, hz(from + scale[i % scale.length]), 0.3, g);
};

/** Pisadas según el suelo de cada isla. */
const GROUND: Record<IslandId, { f: number; q: number; d: number; g: number; body: number }> = {
  pradera: { f: 1500, q: 0.8, d: 0.07, g: 0.1, body: 170 },
  playa: { f: 2600, q: 0.6, d: 0.11, g: 0.09, body: 130 },
  bosque: { f: 1100, q: 1.1, d: 0.08, g: 0.13, body: 150 },
  nieve: { f: 3400, q: 1.8, d: 0.13, g: 0.12, body: 120 },
  luna: { f: 600, q: 1, d: 0.12, g: 0.12, body: 210 },
  guarderia: { f: 700, q: 2, d: 0.05, g: 0.12, body: 260 },
  casa: { f: 850, q: 1.6, d: 0.05, g: 0.12, body: 200 },
};

const EFFECTS_TABLE = {
  // ── Interfaz ──
  tap: (o, t, v) => {
    tone(o, t, { f: 520 * v.rate, to: 780 * v.rate, d: 0.07, g: 0.24 });
    hiss(o, t, { f: 3200, d: 0.012, g: 0.05 });
  },
  type: (o, t, v) => INSTRUMENTS.kalimba(o, t, hz(72) * v.rate, 0.1, 0.06),
  twirl: (o, t) => {
    hiss(o, t, { f: 500, to: 2600, d: 0.7, g: 0.07, a: 0.2, q: 1.6 });
    phrase(o, t + 0.05, "campana", 0.05, [[76, 0, 0.1], [79, 0.12, 0.1], [83, 0.24, 0.1], [88, 0.36, 0.3]]);
  },
  toggle: (o, t) => {
    tone(o, t, { f: 420, d: 0.05, g: 0.12, type: "triangle" });
    tone(o, t + 0.06, { f: 720, d: 0.09, g: 0.12, type: "triangle" });
  },
  open: (o, t) => {
    hiss(o, t, { f: 700, to: 3200, d: 0.2, g: 0.06, a: 0.06 });
    phrase(o, t + 0.02, "marimba", 0.09, [[67, 0, 0.1], [74, 0.06, 0.15]]);
  },
  close: (o, t) => {
    hiss(o, t, { f: 2800, to: 600, d: 0.17, g: 0.05, a: 0.03 });
    phrase(o, t, "marimba", 0.08, [[72, 0, 0.1], [65, 0.06, 0.12]]);
  },
  cancel: (o, t) => phrase(o, t, "marimba", 0.15, [[62, 0, 0.1], [57, 0.1, 0.2]]),
  alert: (o, t) => phrase(o, t, "campana", 0.12, [[79, 0, 0.2], [76, 0.13, 0.3]]),
  tick: (o, t, v) => tone(o, t, { f: 980 * v.rate, to: 860 * v.rate, d: 0.06, g: 0.26 }),
  shutter: (o, t) => {
    hiss(o, t, { f: 4200, d: 0.03, g: 0.28 });
    hiss(o, t + 0.075, { f: 2300, d: 0.05, g: 0.24 });
    tone(o, t + 0.11, { f: 1500, to: 2600, d: 0.22, g: 0.025 });
  },

  // ── Premios ──
  coin: (o, t, v) => {
    phrase(o, t, "campana", 0.12, [[83, 0, 0.1], [88, 0.075, 0.4]]);
    tone(o, t + 0.075, { f: 1318 * v.rate, d: 0.2, g: 0.02, type: "square" });
  },
  buy: (o, t) => {
    for (let i = 0; i < 4; i += 1) tone(o, t + i * 0.045, { f: rand(2300, 3400), d: 0.1, g: 0.055 });
    phrase(o, t + 0.16, "campana", 0.13, [[76, 0, 0.1], [83, 0.08, 0.1], [88, 0.16, 0.5]]);
  },
  wear: (o, t) => {
    hiss(o, t, { f: 1200, to: 2800, d: 0.16, g: 0.12, a: 0.05 });
    phrase(o, t + 0.12, "ukelele", 0.12, [[72, 0, 0.1], [76, 0.06, 0.1], [79, 0.12, 0.3]]);
  },
  place: (o, t) => {
    tone(o, t, { f: 210, to: 90, d: 0.13, g: 0.35 });
    hiss(o, t, { f: 800, d: 0.06, g: 0.2 });
    phrase(o, t + 0.13, "marimba", 0.12, [[74, 0, 0.1], [81, 0.08, 0.2]]);
  },
  gift: (o, t) => {
    hiss(o, t, { f: 3000, to: 5200, d: 0.22, g: 0.07, a: 0.04 });
    phrase(o, t + 0.12, "caja", 0.12, [[67, 0, 0.1], [71, 0.09, 0.1], [74, 0.18, 0.1], [79, 0.27, 0.6]]);
    twinkle(o, t + 0.45, 0.03, 6);
  },
  badge: (o, t) => {
    phrase(o, t, "campana", 0.12, [[72, 0, 0.1], [76, 0.1, 0.1], [79, 0.2, 0.1], [84, 0.32, 0.8]]);
    phrase(o, t + 0.32, "ukelele", 0.07, [[60, 0, 0.6], [64, 0.02, 0.6], [67, 0.04, 0.6]]);
  },
  sparkle: (o, t) => twinkle(o, t, 0.045, 7, 0.045),

  // ── Cuerpo y suelo ──
  step: (o, t, v) => {
    const s = GROUND[v.island];
    hiss(o, t, { f: s.f * rand(0.85, 1.15), q: s.q, d: s.d, g: s.g * 2 * v.force, a: 0.006 });
    tone(o, t, { f: s.body * rand(0.94, 1.06), to: s.body * 0.6, d: 0.06, g: 0.14 * v.force });
  },
  jump: (o, t, v) => tone(o, t, { f: 250 * v.rate, to: 620 * v.rate, d: 0.16, g: 0.1 * v.force, a: 0.01 }),
  land: (o, t, v) => {
    const s = GROUND[v.island];
    tone(o, t, { f: 150, to: 62, d: 0.13, g: 0.3 * v.force });
    hiss(o, t, { f: s.f * 0.7, d: 0.11, g: s.g * 1.4 * v.force });
  },
  shake: (o, t) => {
    for (let i = 0; i < 5; i += 1) hiss(o, t + i * 0.07, { f: i % 2 ? 1500 : 2300, d: 0.07, g: 0.09, a: 0.02 });
  },
  peck: (o, t) => {
    for (let i = 0; i < 3; i += 1) tone(o, t + 0.12 + i * 0.37, { f: 1300, to: 700, d: 0.035, g: 0.12, type: "triangle" });
  },

  // ── Cuidados ──
  serve: (o, t) => {
    tone(o, t, { f: 1500, to: 420, d: 0.5, g: 0.06, a: 0.03 });
    tone(o, t + 0.55, { f: 230, to: 110, d: 0.11, g: 0.28 });
    INSTRUMENTS.campana(o, t + 0.56, hz(91), 0.2, 0.05);
  },
  bite: (o, t, v) => {
    for (let i = 0; i < 3; i += 1) hiss(o, t + i * 0.035, { f: rand(1300, 2600) * v.rate, q: 1.6, d: 0.055, g: 0.5 });
    tone(o, t, { f: 190, to: 120, d: 0.08, g: 0.28 });
  },
  candy: (o, t, v) => {
    hiss(o, t, { f: 3600 * v.rate, q: 2.5, d: 0.04, g: 0.26 });
    INSTRUMENTS.caja(o, t + 0.03, hz(76) * v.rate, 0.2, 0.07);
  },
  gulp: (o, t) => {
    tone(o, t, { f: 260, to: 130, d: 0.1, g: 0.22 });
    tone(o, t + 0.12, { f: 170, to: 330, d: 0.09, g: 0.2 });
  },
  shower: (o, t, v) => {
    const d = v.length;
    // Grifo, agua, burbujas y las últimas gotas.
    for (const at of [0, 0.09]) tone(o, t + at, { f: 1500, to: 2100, d: 0.07, g: 0.035, type: "triangle" });
    hiss(o, t + 0.12, { f: 2600, q: 0.5, d: d * 0.68, g: 0.15, a: 0.25, hold: true });
    hiss(o, t + 0.2, { f: 5600, kind: "highpass", d: d * 0.62, g: 0.05, a: 0.25, hold: true });
    for (let at = 0.4; at < d * 0.8; at += rand(0.07, 0.16)) bubble(o, t + at, rand(0.04, 0.09), rand(450, 1300));
    for (let i = 0; i < 4; i += 1) bubble(o, t + d * 0.74 + i * 0.16, 0.08, rand(900, 1500));
    twinkle(o, t + d * 0.95, 0.045, 5);
  },
  potion: (o, t) => {
    tone(o, t, { f: 480, to: 180, d: 0.08, g: 0.2 });
    for (let i = 0; i < 6; i += 1) bubble(o, t + 0.2 + i * 0.11, 0.1, 340 + i * 60);
    phrase(o, t + 0.95, "campana", 0.1, [[72, 0, 0.2], [76, 0.1, 0.2], [79, 0.2, 0.2], [84, 0.3, 0.9]]);
  },
  poop: (o, t) => {
    tone(o, t, { f: 170, to: 80, d: 0.22, g: 0.25, type: "triangle", vib: [28, 0.18] });
    tone(o, t + 0.24, { f: 420, to: 160, d: 0.09, g: 0.25 });
  },
  swarm: (o, t) => {
    for (const f of [215, 243, 262]) tone(o, t, { f, to: f * 1.7, d: 0.9, g: 0.035, a: 0.05, type: "sawtooth", vib: [19, 0.05], lp: 2400 });
  },
  lightsOff: (o, t) => {
    hiss(o, t, { f: 2600, d: 0.02, g: 0.3 });
    phrase(o, t + 0.12, "caja", 0.08, [[76, 0, 0.4], [72, 0.2, 0.4], [67, 0.4, 0.9]]);
  },
  lightsOn: (o, t) => {
    hiss(o, t, { f: 3400, d: 0.02, g: 0.3 });
    phrase(o, t + 0.1, "marimba", 0.1, [[67, 0, 0.1], [72, 0.09, 0.1], [76, 0.18, 0.3]]);
  },
  travel: (o, t) => {
    hiss(o, t, { f: 300, to: 2400, d: 0.9, g: 0.16, a: 0.4, q: 0.8 });
    phrase(o, t + 0.1, "marimba", 0.09, [[60, 0, 0.1], [64, 0.09, 0.1], [67, 0.18, 0.1], [72, 0.27, 0.1], [76, 0.36, 0.1], [79, 0.45, 0.4]]);
  },
  pause: (o, t) => phrase(o, t, "caja", 0.11, [[79, 0, 0.2], [76, 0.14, 0.2], [72, 0.28, 0.2], [74, 0.42, 0.6]]),

  // ── Huevos ──
  egg: (o, t) => {
    tone(o, t, { f: 300, to: 700, d: 0.12, g: 0.18 });
    phrase(o, t + 0.12, "caja", 0.12, [[72, 0, 0.1], [76, 0.1, 0.1], [79, 0.2, 0.5]]);
  },
  knock: (o, t, v) => {
    tone(o, t, { f: 640 * v.rate, to: 420 * v.rate, d: 0.06, g: 0.22, type: "triangle" });
    tone(o, t + 0.13, { f: 720 * v.rate, to: 470 * v.rate, d: 0.06, g: 0.16, type: "triangle" });
  },
  warm: (o, t) => {
    hiss(o, t, { f: 420, to: 800, d: 0.6, g: 0.1, a: 0.2 });
    phrase(o, t + 0.05, "kalimba", 0.13, [[64, 0, 0.2], [67, 0.13, 0.2], [71, 0.26, 0.5]]);
  },
  crack: (o, t) => {
    [0, 0.32, 0.55, 0.7, 0.8].forEach((at, i) => {
      hiss(o, t + at, { f: 2400 + i * 350, q: 2, d: 0.035, g: 0.22 + i * 0.03 });
      tone(o, t + at, { f: 900 + i * 130, to: 500, d: 0.03, g: 0.12, type: "triangle" });
    });
  },
  hatch: (o, t) => {
    hiss(o, t, { f: 1800, d: 0.2, g: 0.32, q: 0.5 });
    phrase(o, t + 0.05, "ukelele", 0.15, [[60, 0, 0.1], [64, 0.08, 0.1], [67, 0.16, 0.1], [72, 0.24, 0.1], [76, 0.34, 0.9]]);
    phrase(o, t + 0.39, "campana", 0.09, [[84, 0, 0.9], [88, 0.05, 0.9], [91, 0.1, 0.9]]);
    twinkle(o, t + 0.6, 0.035, 9);
  },
  lay: (o, t) => {
    tone(o, t, { f: 230, to: 820, d: 0.14, g: 0.22 });
    phrase(o, t + 0.2, "caja", 0.1, [[74, 0, 0.1], [78, 0.1, 0.1], [81, 0.2, 0.6]]);
  },

  // ── Escenas ──
  evoReady: (o, t) => {
    twinkle(o, t, 0.05, 11, 0.06, 76);
    phrase(o, t + 0.5, "colchon", 0.1, [[60, 0, 1.2], [67, 0, 1.2], [74, 0, 1.2]]);
  },
  evolving: (o, t) => {
    const end = CHARGE + MORPH;
    tone(o, t, { f: 98, to: 196, d: end, g: 0.13, a: 1, hold: true, type: "sawtooth", lp: 600 });
    tone(o, t, { f: 147, to: 588, d: end, g: 0.06, a: 1.2, hold: true, vib: [6, 0.01] });
    hiss(o, t + CHARGE, { f: 500, to: 7000, d: MORPH, g: 0.09, a: MORPH * 0.8, q: 1.2 });
    // Un pulso por cada cambio de silueta, siempre un poco más agudo.
    swapTimes().forEach((at, i) => {
      INSTRUMENTS.marimba(o, t + CHARGE + at, 262 * 2 ** (i / 9), 0.2, 0.17);
      INSTRUMENTS.campana(o, t + CHARGE + at + 0.04, 524 * 2 ** (i / 9), 0.2, 0.045);
    });
  },
  evolve: (o, t) => {
    tone(o, t, { f: 120, to: 40, d: 0.7, g: 0.4 });
    hiss(o, t, { f: 6000, to: 900, d: 1, g: 0.18, q: 0.4 });
    phrase(o, t + 0.12, "sintetizador", 0.12, [[60, 0, 0.12], [64, 0.13, 0.12], [67, 0.26, 0.12], [72, 0.4, 0.3], [71, 0.72, 0.12], [74, 0.86, 0.12]]);
    phrase(o, t + 1.12, "sintetizador", 0.1, [[60, 0, 1.1], [67, 0, 1.1], [72, 0, 1.1], [76, 0, 1.1]]);
    twinkle(o, t + 1.15, 0.045, 11, 0.07);
  },
  graduate: (o, t) => {
    phrase(o, t, "sintetizador", 0.11, [[67, 0, 0.16], [67, 0.2, 0.1], [67, 0.34, 0.1], [72, 0.48, 0.34], [76, 0.86, 0.2], [74, 1.1, 0.2], [76, 1.34, 0.2], [79, 1.6, 1.2]]);
    phrase(o, t + 1.6, "sintetizador", 0.07, [[60, 0, 1.4], [64, 0, 1.4], [72, 0, 1.4]]);
    for (let i = 0; i < 9; i += 1) hiss(o, t + 0.05 + i * rand(0.12, 0.22), { f: rand(1400, 3800), d: 0.06, g: 0.15 });
    // El globo se la lleva.
    tone(o, t + 3.2, { f: 300, to: 1250, d: 3.4, g: 0.035, a: 0.6, hold: true, vib: [5, 0.02] });
    phrase(o, t + 3.2, "caja", 0.1, [[72, 0, 0.4], [76, 0.45, 0.4], [79, 0.9, 0.4], [84, 1.35, 0.6], [83, 2, 0.4], [79, 2.45, 0.4], [84, 2.9, 1.4]]);
  },
  heartbeats: (o, t) => {
    BEATS.forEach((b, i) => {
      const force = 0.5 * (1 - i * 0.17);
      for (const [at, f, k] of [[0, 62, 1], [0.24, 54, 0.7]]) {
        tone(o, t + b + at, { f, d: 0.22, g: force * k, a: 0.012 });
        tone(o, t + b + at, { f: f * 2, d: 0.13, g: force * k * 0.4, type: "triangle" });
      }
    });
    phrase(o, t, "colchon", 0.07, [[45, 0, 4.6], [52, 0, 4.6], [60, 1, 3.6]]);
  },
  collapse: (o, t) => {
    tone(o, t, { f: 90, to: 45, d: 0.5, g: 0.5 });
    hiss(o, t, { f: 500, d: 0.25, g: 0.22 });
    phrase(o, t + 0.35, "colchon", 0.11, [[57, 0, 1.2], [60, 0, 1.2], [64, 0, 1.2]]);
  },
  soul: (o, t) => {
    // Nana lenta que sube con el alma.
    phrase(o, t, "piano", 0.14, [[64, 0, 0.5], [67, 0.46, 0.5], [71, 0.92, 0.5], [74, 1.38, 0.5], [76, 1.84, 0.5], [79, 2.3, 0.5], [83, 2.76, 0.5], [86, 3.22, 1.2]]);
    phrase(o, t, "colchon", 0.08, [[52, 0, 1.9], [59, 0, 1.9], [48, 1.84, 2.2], [55, 1.84, 2.2], [64, 1.84, 2.2]]);
    twinkle(o, t + 3.5, 0.025, 8, 0.09);
  },
  bell: (o, t) => {
    tone(o, t + 0.5, { f: 80, to: 42, d: 0.4, g: 0.5 });
    hiss(o, t + 0.5, { f: 400, d: 0.3, g: 0.2 });
    [196, 392, 541, 784].forEach((f, i) => tone(o, t + 0.75, { f, d: 3 - i * 0.5, g: 0.16 / (i + 1) }));
    phrase(o, t + 1.5, "piano", 0.09, [[64, 0, 0.6], [62, 0.6, 0.6], [60, 1.2, 1.6]]);
  },

  // ── Juegos ──
  go: (o, t) => phrase(o, t, "chip", 0.13, [[72, 0, 0.09], [72, 0.14, 0.09], [84, 0.28, 0.3]]),
  good: (o, t, v) => {
    INSTRUMENTS.marimba(o, t, hz(79) * v.rate, 0.12, 0.17);
    INSTRUMENTS.campana(o, t + 0.05, hz(86) * v.rate, 0.2, 0.08);
  },
  bad: (o, t) => {
    tone(o, t, { f: 210, to: 95, d: 0.26, g: 0.34, type: "sawtooth", lp: 900, vib: [22, 0.08] });
    hiss(o, t, { f: 500, d: 0.09, g: 0.18 });
  },
  fruit: (o, t, v) => {
    tone(o, t, { f: 310, to: 150, d: 0.08, g: 0.25 });
    INSTRUMENTS.marimba(o, t + 0.03, hz(76) * v.rate, 0.14, 0.15);
  },
  splash: (o, t) => {
    splash(o, t, 0.22);
    phrase(o, t + 0.16, "marimba", 0.13, [[74, 0, 0.1], [81, 0.08, 0.2]]);
  },
  bonk: (o, t, v) => {
    tone(o, t, { f: 440 * v.rate, to: 160, d: 0.1, g: 0.3 });
    tone(o, t + 0.05, { f: 300 * v.rate, to: 900 * v.rate, d: 0.18, g: 0.12, vib: [24, 0.12] });
  },
  gate: (o, t, v) => {
    hiss(o, t, { f: 3000, to: 1200, d: 0.16, g: 0.13 });
    INSTRUMENTS.campana(o, t, hz(83) * v.rate, 0.3, 0.11);
  },
  star: (o, t, v) => {
    INSTRUMENTS.caja(o, t, hz(72) * v.rate, 0.2, 0.13);
    INSTRUMENTS.caja(o, t + 0.06, hz(79) * v.rate, 0.3, 0.1);
  },
  hook: (o, t) => {
    for (const at of [0, 0.11, 0.22]) tone(o, t + at, { f: 1250, to: 1500, d: 0.07, g: 0.18, type: "triangle" });
    splash(o, t, 0.1);
  },
  drum: (o, t) => {
    for (let i = 0; i < 6; i += 1) hiss(o, t + i * 0.045, { f: 1700, d: 0.05, g: 0.07 + i * 0.02, q: 0.6 });
  },
  whistle: (o, t) => {
    for (const [at, d] of [[0, 0.12], [0.17, 0.4]]) tone(o, t + at, { f: 2300, d, g: 0.07, hold: true, a: 0.015, vib: [32, 0.03] });
  },
  win: (o, t) => {
    phrase(o, t, "sintetizador", 0.1, [[72, 0, 0.1], [76, 0.11, 0.1], [79, 0.22, 0.1], [84, 0.35, 0.15], [79, 0.55, 0.1], [84, 0.68, 0.7]]);
    phrase(o, t + 0.68, "ukelele", 0.1, [[60, 0, 0.8], [64, 0.02, 0.8], [67, 0.04, 0.8], [72, 0.06, 0.8]]);
    twinkle(o, t + 0.75, 0.035, 9);
  },
  lose: (o, t) => {
    [[67, 0], [66, 0.22], [65, 0.44], [64, 0.68]].forEach(([m, at], i) =>
      cry(o, t + at, { f: hz(m - 12), bend: i === 3 ? [1, 1, 0.92] : [1, 0.99], d: i === 3 ? 0.75 : 0.2, g: 0.11, mouth: [[500, 1100], [380, 800]], vib: i === 3 ? [6, 0.025] : undefined }));
  },
} satisfies Record<string, Recipe>;

export type SoundEffect = keyof typeof EFFECTS_TABLE;
export const EFFECTS: Record<SoundEffect, Recipe> = EFFECTS_TABLE;

/** Escenas con guion: si llegan tarde, mejor callar. */
export const CUTSCENE = new Set<SoundEffect>(["heartbeats", "collapse", "soul", "bell", "evolving"]);
