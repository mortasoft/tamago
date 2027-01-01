import type { Stage } from "../game/types";
import type { TraitId } from "../game/personality";
import { cry, hiss, INSTRUMENTS, type Out, rand, tone } from "./synth";

export type VoiceMood = "happy" | "hello" | "curious" | "no" | "hungry" | "sad" | "tired" | "sick" | "yum" | "snore" | "wake" | "angry" | "sneeze";

type Throat =
  | "pio" | "cuac" | "cacareo" | "kikiriki" | "graznido" | "ulular" | "chillido" | "pavo"
  | "hocico" | "raton" | "ladrido" | "maullido" | "aullido" | "rugido" | "grunido"
  | "blob" | "fantasma" | "burbuja" | "brillo";

interface Voice {
  throat: Throat;
  /** Tono de adulta en hercios. */
  f: number;
}

const v = (throat: Throat, f: number): Voice => ({ throat, f });

export const VOICES: Record<string, Voice> = {
  pollito: v("pio", 2500), pato: v("cuac", 330), polluelo: v("pio", 2150), halcon: v("chillido", 1500), gallina: v("cacareo", 430),
  gallo_rey: v("kikiriki", 520), pavo_real: v("pavo", 560), pinguino: v("graznido", 290),
  gazapo: v("hocico", 780), conejo_miel: v("hocico", 640), conejo_lop: v("hocico", 540), liebre: v("hocico", 700), conejo_nieve: v("hocico", 680),
  conejo_luna: v("hocico", 740), conejo_zanahoria: v("hocico", 620), conejo_bosque: v("hocico", 580),
  ratoncito: v("raton", 1900), hamster: v("raton", 1550), raton_pillo: v("raton", 1700), ardilla: v("raton", 1350), erizo: v("raton", 1000),
  capibara: v("raton", 620), raton_queso: v("raton", 1600), chinchilla: v("raton", 1250),
  cachorrito: v("ladrido", 430), perrito_shiba: v("ladrido", 360), corgi: v("ladrido", 320), gatito_michi: v("maullido", 560), gatito_calico: v("maullido", 620),
  lobo_nieve: v("aullido", 330), panda_oso: v("grunido", 190), tigre_mini: v("rugido", 210),
  pipo: v("blob", 420), lumi: v("brillo", 700), moko: v("blob", 330), grum: v("grunido", 210), chispa: v("brillo", 820), nubea: v("blob", 520),
  bubu: v("burbuja", 380), umbra: v("fantasma", 420), drako: v("rugido", 260), ignis: v("rugido", 230), axol: v("burbuja", 520), nimbo: v("blob", 460),
  buhos: v("ulular", 390), slime_rey: v("burbuja", 260), sombro: v("fantasma", 340), mapache: v("hocico", 420),
  dragoncito: v("rugido", 440), draco_brasa: v("rugido", 360), draco_escama: v("grunido", 290), wyvern: v("chillido", 980),
  draco_jade: v("rugido", 310), dragon_rubi: v("rugido", 195), dragon_celeste: v("rugido", 240), dragon_obsidiana: v("grunido", 170),
  hadita: v("brillo", 960), petalo: v("brillo", 860), duendecillo: v("burbuja", 620), silfide: v("brillo", 900),
  hada_rocio: v("brillo", 760), reina_hada: v("brillo", 720), hada_aurora: v("brillo", 680), hada_musgo: v("ulular", 560),
  punos: v("ladrido", 520), karatekin: v("hocico", 580), boxin: v("grunido", 330), ninjato: v("hocico", 680),
  sumoko: v("grunido", 180), maestro_zen: v("hocico", 380), campeon_ring: v("rugido", 250), luchador_tigre: v("rugido", 220),
  fantasmin: v("fantasma", 520), linternin: v("fantasma", 460), espectrin: v("fantasma", 490), polter: v("fantasma", 410),
  velita: v("brillo", 620), rey_espectro: v("fantasma", 290), dama_niebla: v("fantasma", 370), calabazo: v("grunido", 260),
};

export const voiceOf = (speciesId: string): Voice => VOICES[speciesId] ?? v("blob", 420);

const PITCH: Record<Stage, number> = { egg: 1.6, baby: 1.5, child: 1.28, teen: 1.1, adult: 1 };

/** Cada ánimo es un gesto: cuántas sílabas, a qué ritmo y hacia dónde va el tono. */
const GESTURE: Record<Exclude<VoiceMood, "snore" | "sick" | "sneeze">, { notes: number[]; gap: number; long: number; end: number; g: number }> = {
  happy: { notes: [1, 1.18, 1.34], gap: 0.17, long: 0.9, end: 1.15, g: 1 },
  hello: { notes: [1, 1.26], gap: 0.24, long: 1.15, end: 1.1, g: 0.95 },
  curious: { notes: [1.05], gap: 0, long: 1.2, end: 1.35, g: 0.7 },
  no: { notes: [0.95, 0.8], gap: 0.2, long: 0.8, end: 0.82, g: 0.95 },
  hungry: { notes: [1.05, 0.98], gap: 0.42, long: 1.7, end: 0.85, g: 0.7 },
  sad: { notes: [0.92], gap: 0, long: 2.4, end: 0.68, g: 0.65 },
  tired: { notes: [0.85], gap: 0, long: 2.8, end: 0.6, g: 0.55 },
  angry: { notes: [0.78, 0.74, 0.9], gap: 0.19, long: 0.85, end: 0.7, g: 1 },
  yum: { notes: [1, 1.12, 1, 1.25], gap: 0.14, long: 0.7, end: 1.05, g: 0.8 },
  wake: { notes: [0.8, 1.2], gap: 0.5, long: 1.9, end: 1.2, g: 0.75 },
};

type Syllable = (o: Out, t: number, f: number, d: number, end: number, g: number) => void;

const THROATS: Record<Throat, { d: number; say: Syllable }> = {
  pio: { d: 0.09, say: (o, t, f, d, end, g) => tone(o, t, { f: f * 0.85, to: f * end * 1.25, d, g: g * 1.15, a: 0.012 }) },
  cuac: { d: 0.17, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [1.08, 1, 0.86 * end], d, g: g * 0.9, mouth: [[900, 1900], [700, 1500]], rough: 0.2 }) },
  cacareo: { d: 0.12, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [0.8, 1.25, 0.9 * end], d, g: g * 1.05, mouth: [[1000, 2100], [800, 1700]], rough: 0.12 }) },
  kikiriki: { d: 0.17, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [0.85, 1.2, 1.15 * end], d, g: g * 0.75, mouth: [[1100, 2300], [900, 1900]], vib: [13, 0.02] }) },
  graznido: { d: 0.22, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [0.9, 1.1, 0.9 * end], d, g: g * 0.8, mouth: [[700, 1500], [600, 1300]], vib: [24, 0.06], rough: 0.15 }) },
  ulular: { d: 0.26, say: (o, t, f, d, end, g) => {
    tone(o, t, { f, to: f * (0.7 + end * 0.25), d, g: g * 0.85, a: 0.05, hold: true });
    hiss(o, t, { f: f * 2, q: 5, d, g: g * 0.25, a: 0.05, hold: true });
  } },
  chillido: { d: 0.24, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [1.15, 1.2, 0.75 * end], d, g: g * 0.65, mouth: [[1900, 3300], [1500, 2900]], rough: 0.3 }) },
  pavo: { d: 0.3, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [0.8, 1.35, 1.2, 0.8 * end], d, g: g * 0.65, mouth: [[800, 1700], [1100, 2100]] }) },
  hocico: { d: 0.12, say: (o, t, f, d, end, g) => {
    cry(o, t, { f, bend: [0.9, 1.08, end], d, g: g * 0.75, type: "triangle", mouth: [[f * 1.1, 1900], [f * 1.3, 2300]] });
    hiss(o, t, { f: 2800, d: 0.03, g: g * 0.25 });
  } },
  raton: { d: 0.08, say: (o, t, f, d, end, g) => {
    tone(o, t, { f: f * 0.9, to: f * end * 1.12, d, g: g * 1.1, a: 0.01, vib: [30, 0.03] });
    tone(o, t, { f: f * 1.8, to: f * end * 2.2, d: d * 0.7, g: g * 0.12 });
  } },
  ladrido: { d: 0.15, say: (o, t, f, d, end, g) => {
    cry(o, t, { f, bend: d > 0.24 ? [1.3, 1.5, end] : [0.9, 1.3, 0.75 * end], d, g, mouth: [[550, 1200], [900, 1700]], rough: d > 0.24 ? 0.05 : 0.35, a: 0.008 });
  } },
  maullido: { d: 0.3, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [0.88, 1.12, 1.05, 0.85 * end], d, g: g * 0.8, mouth: [[500, 2300], [950, 1300]], vib: [6, 0.012], a: 0.04 }) },
  aullido: { d: 0.24, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: d > 0.3 ? [0.8, 1.35, 1.4, end] : [0.9, 1.25, 0.8 * end], d, g: g * 0.9, mouth: [[450, 950], [600, 1100]], vib: d > 0.3 ? [5, 0.015] : undefined, rough: 0.12 }) },
  rugido: { d: 0.26, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [0.8, 1.15, 0.75 * end], d, g, mouth: [[450, 1100], [750, 1500]], vib: [27, 0.09], rough: 0.4 }) },
  grunido: { d: 0.24, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [0.9, 1.05, 0.85 * end], d, g, mouth: [[380, 850], [480, 1000]], vib: [20, 0.05], rough: 0.12 }) },
  blob: { d: 0.13, say: (o, t, f, d, end, g) => cry(o, t, { f, bend: [0.75, 1.12, end], d, g: g * 0.65, type: "triangle", mouth: [[420, 1100], [820, 1500]] }) },
  fantasma: { d: 0.36, say: (o, t, f, d, end, g) => tone(o, t, { f: f * 0.85, to: f * end * 1.1, d, g: g * 0.6, a: 0.09, hold: true, vib: [6.5, 0.035] }) },
  burbuja: { d: 0.13, say: (o, t, f, d, end, g) => {
    tone(o, t, { f: f * 0.7, to: f * end * 1.6, d, g: g * 1.15, a: 0.02 });
    tone(o, t + d * 0.6, { f: f * 1.4, to: f * 2.6, d: 0.05, g: g * 0.35 });
  } },
  brillo: { d: 0.13, say: (o, t, f, d, end, g) => {
    tone(o, t, { f, to: f * end, d: d * 1.6, g: g * 0.85, a: 0.01, vib: [9, 0.01] });
    tone(o, t, { f: f * 3.01, d: d * 1.3, g: g * 0.12 });
  } },
};

/** La mascota dice algo con su propia voz: más aguda cuanto más pequeña. */
export function speak(o: Out, t: number, speciesId: string, stage: Stage, mood: VoiceMood) {
  const voice = voiceOf(speciesId);
  const { d, say } = THROATS[voice.throat];
  // Los pájaros ya son agudos: de bebés suben menos para no molestar.
  const f = voice.f * PITCH[stage] ** (voice.f > 1200 ? 0.45 : 1) * rand(0.96, 1.04);
  const g = 0.2;
  if (mood === "snore") {
    const low = Math.min(170, Math.max(75, f * 0.22));
    cry(o, t, { f: low, bend: [0.9, 1.1], d: 0.75, g: g * 0.35, mouth: [[330, 800], [480, 1000]], vib: [21, 0.12], rough: 0.5, a: 0.25 });
    hiss(o, t + 0.95, { f: 1000, to: 600, d: 0.6, g: 0.045, a: 0.15 });
    return;
  }
  if (mood === "sick") {
    // Dos toses y un quejido.
    for (const at of [0, 0.27]) {
      hiss(o, t + at, { f: 900 * PITCH[stage], q: 0.8, d: 0.12, g: 0.24 });
      say(o, t + at, f * 0.8, Math.min(0.12, d), 0.7, g * 0.5);
    }
    say(o, t + 0.75, f * 0.88, d * 2.2, 0.75, g * 0.55);
    return;
  }
  if (mood === "sneeze") {
    // Coge aire, se aguanta y estornuda.
    say(o, t, f * 1.05, d * 1.3, 1.35, g * 0.35);
    hiss(o, t + 0.62, { f: 2600 * PITCH[stage] ** 0.5, to: 1100, q: 0.7, d: 0.2, g: 0.26 });
    say(o, t + 0.62, f * 1.25, Math.min(0.14, d), 0.7, g * 0.7);
    return;
  }
  if (voice.throat === "kikiriki" && mood === "happy" && stage === "adult") {
    ([[1, 0, 0.14], [1.15, 0.2, 0.14], [1.4, 0.4, 0.26], [1.3, 0.72, 0.7]] as const).forEach(([k, at, long]) => say(o, t + at, f * k, long, at > 0.6 ? 0.75 : 1, g));
    return;
  }
  const { notes, gap, long, end, g: level } = GESTURE[mood];
  notes.forEach((k, i) => say(o, t + i * Math.max(gap, d * long * 1.12), f * k * rand(0.98, 1.02), d * long, i === notes.length - 1 ? end : 1, g * level));
}

/** Una canción por carácter: semitonos y duración en pulsos. */
const SONGS: Record<TraitId, { beat: number; notes: Array<[number, number]> }> = {
  glotona: { beat: 0.2, notes: [[0, 1], [4, 1], [7, 1], [4, 1], [9, 2], [7, 2], [5, 1], [4, 1], [2, 1], [4, 1], [0, 3]] },
  dormilona: { beat: 0.32, notes: [[7, 2], [4, 1], [5, 2], [2, 1], [4, 2], [0, 3]] },
  juguetona: { beat: 0.17, notes: [[0, 1], [0, 1], [7, 1], [7, 1], [9, 1], [12, 1], [9, 1], [7, 2], [4, 1], [5, 1], [7, 1], [4, 1], [2, 1], [0, 3]] },
  timida: { beat: 0.27, notes: [[4, 1], [5, 1], [7, 2], [4, 1], [2, 1], [4, 2], [0, 3]] },
  curiosa: { beat: 0.21, notes: [[0, 1], [2, 1], [4, 1], [7, 1], [11, 2], [9, 1], [7, 1], [6, 1], [7, 1], [4, 1], [0, 3]] },
  tranquila: { beat: 0.3, notes: [[0, 1], [4, 1], [7, 2], [9, 1], [7, 1], [4, 1], [2, 1], [0, 3]] },
};

/** Cuánto dura una canción, para que la escena cante lo mismo. */
export function songLength(trait: TraitId): number {
  const { beat, notes } = SONGS[trait];
  return notes.reduce((sum, [, n]) => sum + n * beat, 0) + 0.2;
}

/** Canta su canción. Con `skill` por debajo de 1 desafina y se queda a medias. */
export function croon(o: Out, t: number, speciesId: string, stage: Stage, trait: TraitId, skill = 1) {
  const voice = voiceOf(speciesId);
  const { d, say } = THROATS[voice.throat];
  // Las voces muy agudas cantan más abajo: con la melodía encima molestarían.
  const f = voice.f * PITCH[stage] ** (voice.f > 1200 ? 0.3 : 0.7) * (voice.f > 1200 ? 0.6 : 0.95);
  let root = f;
  while (root > 420) root /= 2;
  while (root < 210) root *= 2;
  const { beat, notes } = SONGS[trait];
  const sung = notes.slice(0, Math.max(3, Math.ceil(notes.length * Math.min(1, 0.4 + skill * 0.6))));
  let at = 0;
  sung.forEach(([semi, n], i) => {
    const long = n * beat;
    const off = skill >= 1 ? 0 : rand(-1, 1) * (1 - skill) * 1.6;
    const k = 2 ** ((semi + off) / 12);
    say(o, t + at, f * k, Math.min(long * 0.92, Math.max(d, 0.42)), i === sung.length - 1 && skill < 1 ? 0.75 : 1, 0.17);
    if (skill >= 1) INSTRUMENTS.kalimba(o, t + at, root * k, long, 0.07);
    at += long;
  });
}
