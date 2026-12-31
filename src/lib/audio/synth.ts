/** Piezas básicas de síntesis. Sirven igual en vivo que en un contexto sin conexión. */

export interface Out {
  ctx: BaseAudioContext;
  noise: AudioBuffer;
  dest: AudioNode;
}

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

const FLOOR = 0.0001;

export function makeNoise(ctx: BaseAudioContext, seconds = 3): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  // El final se funde con el principio para que el bucle no haga clic.
  const seam = Math.floor(ctx.sampleRate * 0.05);
  for (let i = 0; i < seam; i += 1) {
    const k = i / seam;
    const at = data.length - seam + i;
    data[at] = data[at] * (1 - k) + data[i] * k;
  }
  return buffer;
}

/** Eco de sala suave, calculado una sola vez. */
export function makeRoom(ctx: BaseAudioContext, seconds = 1.7): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const data = buffer.getChannelData(c);
    let low = 0;
    for (let i = 0; i < length; i += 1) {
      const k = i / length;
      // Las paredes se comen los agudos: cada vez más apagado.
      low += (Math.random() * 2 - 1 - low) * (0.75 - k * 0.6);
      data[i] = low * (1 - k) ** 2.6 * Math.min(1, i / 400);
    }
  }
  return buffer;
}

interface Envelope {
  /** Duración total en segundos. */
  d: number;
  g: number;
  /** Ataque. */
  a?: number;
  /** Mantiene el volumen y suelta al final, en vez de decaer desde el golpe. */
  hold?: boolean;
}

function envelope(o: Out, t: number, { d, g, a = 0.004, hold }: Envelope): GainNode {
  const gain = o.ctx.createGain();
  const p = gain.gain;
  const attack = Math.min(a, d * 0.5);
  p.setValueAtTime(FLOOR, t);
  p.linearRampToValueAtTime(g, t + attack);
  if (hold) p.setValueAtTime(g, t + Math.max(attack, d * 0.6));
  p.exponentialRampToValueAtTime(FLOOR, t + d);
  gain.connect(o.dest);
  return gain;
}

export interface Tone extends Envelope {
  f: number;
  /** Frecuencia al terminar. */
  to?: number;
  type?: OscillatorType;
  /** [veces por segundo, profundidad relativa] */
  vib?: [number, number];
  /** Filtro de paso bajo. */
  lp?: number;
}

export function tone(o: Out, t: number, s: Tone) {
  const osc = o.ctx.createOscillator();
  osc.type = s.type ?? "sine";
  osc.frequency.setValueAtTime(s.f, t);
  if (s.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, s.to), t + s.d);
  if (s.vib) {
    const lfo = o.ctx.createOscillator();
    const depth = o.ctx.createGain();
    lfo.frequency.value = s.vib[0];
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(s.f * s.vib[1], t + Math.min(0.25, s.d * 0.5));
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + s.d);
  }
  const gain = envelope(o, t, s);
  if (s.lp) {
    const filter = o.ctx.createBiquadFilter();
    filter.frequency.value = s.lp;
    osc.connect(filter).connect(gain);
  } else osc.connect(gain);
  osc.start(t);
  osc.stop(t + s.d + 0.02);
}

export interface Hiss extends Envelope {
  f: number;
  to?: number;
  q?: number;
  kind?: BiquadFilterType;
}

export function hiss(o: Out, t: number, s: Hiss) {
  const src = o.ctx.createBufferSource();
  src.buffer = o.noise;
  src.loop = true;
  const filter = o.ctx.createBiquadFilter();
  filter.type = s.kind ?? "bandpass";
  filter.Q.value = s.q ?? 1;
  filter.frequency.setValueAtTime(s.f, t);
  if (s.to) filter.frequency.exponentialRampToValueAtTime(s.to, t + s.d);
  src.connect(filter).connect(envelope(o, t, s));
  src.start(t, Math.random() * 2);
  src.stop(t + s.d + 0.02);
}

export interface Cry {
  /** Tono base; `bend` lo multiplica en puntos repartidos por la duración. */
  f: number;
  bend: number[];
  d: number;
  g: number;
  type?: OscillatorType;
  /** Boca: primer y segundo formante, al empezar y al acabar. */
  mouth?: [[number, number], [number, number]];
  /** Aspereza: ruido que se cuela por la misma boca. */
  rough?: number;
  vib?: [number, number];
  a?: number;
}

/** Garganta con boca: un tono rico filtrado por dos formantes que se mueven. */
export function cry(o: Out, t: number, s: Cry) {
  const { ctx } = o;
  const osc = ctx.createOscillator();
  osc.type = s.type ?? "sawtooth";
  osc.frequency.setValueAtTime(s.f * s.bend[0], t);
  s.bend.slice(1).forEach((b, i) => osc.frequency.linearRampToValueAtTime(s.f * b, t + (s.d * (i + 1)) / (s.bend.length - 1)));
  if (s.vib) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = s.vib[0];
    depth.gain.value = s.f * s.vib[1];
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + s.d);
  }
  const gain = envelope(o, t, { d: s.d, g: s.g, a: s.a ?? 0.018, hold: true });
  const sources: AudioNode[] = [osc];
  if (s.rough) {
    const breath = ctx.createBufferSource();
    breath.buffer = o.noise;
    breath.loop = true;
    const amount = ctx.createGain();
    amount.gain.value = s.rough;
    breath.connect(amount);
    breath.start(t, Math.random() * 2);
    breath.stop(t + s.d + 0.02);
    sources.push(amount);
  }
  if (s.mouth) {
    const [open, close] = s.mouth;
    open.forEach((f, i) => {
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = i ? 6 : 4;
      band.frequency.setValueAtTime(f, t);
      band.frequency.linearRampToValueAtTime(close[i], t + s.d);
      const level = ctx.createGain();
      level.gain.value = i ? 1.3 : 2;
      sources.forEach((src) => src.connect(band));
      band.connect(level).connect(gain);
    });
  } else sources.forEach((src) => src.connect(gain));
  osc.start(t);
  osc.stop(t + s.d + 0.02);
}

// ── Instrumentos ──────────────────────────────────────────

export type Instrument =
  | "ukelele" | "marimba" | "campana" | "caja" | "silbido" | "flauta" | "kalimba" | "piano" | "chip" | "colchon" | "bajo" | "sintetizador";

type Play = (o: Out, t: number, f: number, d: number, g: number) => void;

export const INSTRUMENTS: Record<Instrument, Play> = {
  ukelele: (o, t, f, d, g) => {
    tone(o, t, { f, d: Math.max(0.5, d), g, type: "triangle", a: 0.003 });
    tone(o, t, { f: f * 2, d: 0.22, g: g * 0.35, type: "sawtooth", lp: 2600 });
    hiss(o, t, { f: 2400, d: 0.02, g: g * 0.35 });
  },
  marimba: (o, t, f, d, g) => {
    tone(o, t, { f, d: Math.max(0.45, d * 0.8), g: g * 1.15 });
    tone(o, t, { f: f * 3.93, d: 0.09, g: g * 0.4 });
  },
  campana: (o, t, f, d, g) => {
    tone(o, t, { f, d: Math.max(1.1, d), g: g * 0.8 });
    tone(o, t, { f: f * 2.76, d: 0.5, g: g * 0.22 });
    tone(o, t, { f: f * 5.4, d: 0.16, g: g * 0.12 });
  },
  caja: (o, t, f, d, g) => {
    tone(o, t, { f: f * 2, d: Math.max(0.9, d), g: g * 0.75 });
    tone(o, t, { f: f * 6.02, d: 0.14, g: g * 0.16 });
    tone(o, t, { f, d: 0.5, g: g * 0.25, type: "triangle" });
  },
  silbido: (o, t, f, d, g) => {
    tone(o, t, { f, d: d + 0.08, g: g * 0.8, a: 0.035, hold: true, vib: [5.5, 0.009] });
    hiss(o, t, { f, q: 9, d: d + 0.05, g: g * 0.35, a: 0.03, hold: true });
  },
  flauta: (o, t, f, d, g) => {
    tone(o, t, { f, d: d + 0.12, g, a: 0.05, hold: true, vib: [4.6, 0.007], type: "triangle", lp: 2400 });
    hiss(o, t, { f: f * 3, q: 4, d: 0.09, g: g * 0.3, a: 0.02 });
  },
  kalimba: (o, t, f, d, g) => {
    tone(o, t, { f, d: Math.max(0.8, d), g, type: "sine", a: 0.002 });
    tone(o, t, { f: f * 5.05, d: 0.07, g: g * 0.25 });
    tone(o, t, { f: f * 2, d: 0.3, g: g * 0.2, type: "triangle" });
  },
  piano: (o, t, f, d, g) => {
    tone(o, t, { f, d: Math.max(1.4, d * 1.4), g, type: "triangle", a: 0.006, lp: 1900 });
    tone(o, t, { f: f * 2.003, d: 0.9, g: g * 0.3 });
    tone(o, t, { f: f * 3.01, d: 0.35, g: g * 0.12 });
  },
  chip: (o, t, f, d, g) => tone(o, t, { f, d: Math.max(0.1, d * 0.85), g: g * 0.5, type: "square", hold: true, lp: 4200 }),
  sintetizador: (o, t, f, d, g) => {
    for (const k of [0.996, 1.004]) tone(o, t, { f: f * k, d: d + 0.5, g: g * 0.4, a: 0.12, hold: true, type: "sawtooth", lp: 1500 });
  },
  colchon: (o, t, f, d, g) => {
    for (const k of [0.995, 1.005]) tone(o, t, { f: f * k, d: d + 0.7, g: g * 0.5, a: Math.min(0.7, d * 0.4), hold: true, type: "triangle", lp: 1100 });
  },
  bajo: (o, t, f, d, g) => {
    tone(o, t, { f, d: Math.max(0.28, d * 0.9), g, a: 0.008, type: "triangle", lp: 700 });
    // Los móviles no reproducen los graves: el armónico deja oír el bajo.
    tone(o, t, { f: f * 2, d: 0.2, g: g * 0.35 });
  },
};

export type Drum = "bombo" | "caja" | "platillo" | "maraca" | "madera" | "cascabel";

export const DRUMS: Record<Drum, (o: Out, t: number, g: number) => void> = {
  bombo: (o, t, g) => {
    tone(o, t, { f: 130, to: 46, d: 0.2, g });
    hiss(o, t, { f: 1200, d: 0.015, g: g * 0.3 });
  },
  caja: (o, t, g) => {
    hiss(o, t, { f: 1900, q: 0.6, d: 0.13, g: g * 0.8 });
    tone(o, t, { f: 210, to: 150, d: 0.08, g: g * 0.5, type: "triangle" });
  },
  platillo: (o, t, g) => hiss(o, t, { f: 8000, kind: "highpass", d: 0.045, g: g * 0.5 }),
  maraca: (o, t, g) => hiss(o, t, { f: 5200, q: 1.4, d: 0.07, g: g * 0.6, a: 0.02 }),
  madera: (o, t, g) => tone(o, t, { f: 950, to: 820, d: 0.06, g: g * 0.6 }),
  cascabel: (o, t, g) => {
    for (const f of [5200, 6700, 8100]) tone(o, t, { f: f * rand(0.98, 1.02), d: 0.09, g: g * 0.13 });
    hiss(o, t, { f: 7500, d: 0.08, g: g * 0.35, a: 0.01 });
  },
};

/** Toca una melodía corta: [nota MIDI, comienzo, duración]. */
export function phrase(o: Out, t: number, inst: Instrument, g: number, notes: Array<[number, number, number]>) {
  for (const [midi, at, d] of notes) INSTRUMENTS[inst](o, t + at, hz(midi), d, g);
}
