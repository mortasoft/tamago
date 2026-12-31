import type { IslandId } from "../world/island-list";
import type { Drum, Instrument } from "./synth";

export type TrackId = IslandId | "nana" | "juego" | "recuerdo";

interface Track {
  bpm: number;
  /** Nota MIDI del primer grado, en la octava de la melodía. */
  root: number;
  scale: number[];
  /** Corcheas por compás. */
  steps: 6 | 8;
  /** 0 recto, 0.33 bien balanceado. */
  swing?: number;
  /** Ocho compases por parte: grado del acorde y melodía ("-" alarga, "." calla, "7," octava grave). */
  parts: Record<"A" | "B", Array<[number, string]>>;
  leads: [Instrument, Instrument];
  comp: { inst: Instrument; g: number; pattern: string };
  bass: string;
  pad: number;
  drums?: Partial<Record<Drum, string>>;
  form: string;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];

/** En el acompañamiento, 0 a 3 son notas del acorde y "x" el acorde entero. */
export const TRACKS: Record<TrackId, Track> = {
  pradera: {
    bpm: 104, root: 72, scale: MAJOR, steps: 8, swing: 0.12,
    parts: {
      A: [[1, "3 - 5 . 6 5 3 ."], [6, "1 - 3 . 5 3 1 ."], [4, "4 - 6 . 8 6 4 ."], [5, "5 - 2 3 2 - . ."], [1, "3 - 5 . 6 5 3 ."], [6, "6 - 5 3 6 - 8 ."], [5, "9 - 7 . 5 6 7 ."], [1, "8 - - - . . . ."]],
      B: [[4, "6 - 8 . 6 - 4 ."], [5, "5 - 7 . 9 - 7 ."], [3, "5 - 3 . 5 - 7 ."], [6, "6 - - . 3 5 6 ."], [4, "8 - 6 . 4 - 6 ."], [5, "7 - 5 . 2 3 5 ."], [1, "8 - - - 5 3 5 ."], [1, "1 - - - . . . ."]],
    },
    leads: ["silbido", "marimba"],
    comp: { inst: "ukelele", g: 0.5, pattern: "0 . x . 2 . x 1" },
    bass: "1 . . . 5 . . .", pad: 0.25,
    drums: { bombo: "x...x...", maraca: "..x...x.", madera: "......x." },
    form: "iAAB*bAB",
  },
  playa: {
    bpm: 92, root: 67, scale: MAJOR, steps: 8, swing: 0.24,
    parts: {
      A: [[1, "5 . 3 5 . 6 5 ."], [5, "7 . 5 2 . 5 . ."], [4, "6 . 4 6 . 8 6 ."], [5, "5 - - 4 2 . . ."], [1, "3 . 3 5 . 6 8 ."], [5, "7 . 5 7 . 9 7 ."], [4, "8 6 4 . 6 5 4 ."], [1, "3 - 1 - . . . ."]],
      B: [[6, "8 - - 6 . 8 . ."], [3, "7 - - 5 . 7 . ."], [4, "6 - - 4 . 6 8 ."], [1, "5 - 3 - . . . ."], [6, "8 - - 6 . 8 . ."], [3, "10 - - 7 . 5 . ."], [4, "8 6 4 . 6 8 . ."], [5, "9 - 7 - 5 . . ."]],
    },
    leads: ["marimba", "flauta"],
    comp: { inst: "ukelele", g: 0.55, pattern: ". . x . . . x ." },
    bass: "1 . . 1 . 5 . .", pad: 0.2,
    drums: { bombo: "..x...x.", maraca: "x.xxx.xx", madera: "x..x..x." },
    form: "iAAB*bAB",
  },
  bosque: {
    bpm: 84, root: 62, scale: DORIAN, steps: 8, swing: 0.18,
    parts: {
      A: [[1, "1 . 3 5 - . 4 3"], [4, "6 - 4 . . . . ."], [1, "5 . 3 1 - . 2 3"], [7, "2 - 7, . . . . ."], [1, "1 . 3 5 - . 7 8"], [4, "6 - 8 . 6 4 . ."], [7, "7 5 4 2 . 4 2 ."], [1, "1 - - - . . . ."]],
      B: [[3, "7 - 5 3 . 5 . ."], [7, "9 - 7 4 . 2 . ."], [4, "8 - 6 4 . 6 . ."], [1, "5 - - - . . . ."], [3, "7 - 5 3 . 5 7 ."], [7, "9 - 7 9 . 11 . ."], [4, "8 6 4 . 6 4 . ."], [1, "3 2 1 - . . . ."]],
    },
    leads: ["flauta", "kalimba"],
    comp: { inst: "kalimba", g: 0.55, pattern: "0 . 1 2 . 1 3 ." },
    bass: "1 . . . . . 5 .", pad: 0.45,
    drums: { madera: "x..x..x.", maraca: "....x..." },
    form: "iAAB*bAB",
  },
  nieve: {
    bpm: 92, root: 65, scale: MAJOR, steps: 6,
    parts: {
      A: [[1, "5 - 3 5 - 8"], [3, "7 - - 5 - ."], [4, "6 - 4 6 - 8"], [1, "5 - - 3 - ."], [4, "4 - 6 8 - 6"], [1, "5 - 3 1 - 3"], [2, "2 - 4 6 - 4"], [5, "5 - - . . ."]],
      B: [[6, "8 - 6 3 - 6"], [3, "7 - 5 3 - 5"], [4, "6 - 8 10 - 8"], [1, "9 - 8 5 - ."], [4, "6 - 4 6 - 8"], [3, "7 - 5 3 - 5"], [2, "4 - 3 2 - 4"], [5, "5 - 7 9 - ."]],
    },
    leads: ["campana", "flauta"],
    comp: { inst: "caja", g: 0.35, pattern: "0 1 2 3 2 1" },
    bass: "1 . . 5 . .", pad: 0.45,
    drums: { cascabel: "x..x.x" },
    form: "iAAB*bAB",
  },
  luna: {
    bpm: 66, root: 64, scale: LYDIAN, steps: 8,
    parts: {
      A: [[1, "5 - - - 8 - - -"], [2, "9 - - - 6 - - ."], [1, "7 - - - 5 - 3 -"], [2, "4 - - - - - . ."], [6, "3 - - - 8 - 7 -"], [2, "6 - - - 9 - - ."], [1, "5 - - - - - - -"], [1, ". . . . . . . ."]],
      B: [[6, "10 - - - 8 - - -"], [3, "7 - - - 10 - - ."], [4, "11 - - - 8 - 6 -"], [2, "9 - - - - - . ."], [6, "8 - - - 6 - 5 -"], [3, "7 - - - 5 - - ."], [2, "6 - 4 - 2 - - -"], [1, "1 - - - - - . ."]],
    },
    leads: ["sintetizador", "campana"],
    comp: { inst: "campana", g: 0.28, pattern: "0 . 2 . 3 . 1 ." },
    bass: "1 . . . . . . .", pad: 0.8,
    form: "iA*Bb",
  },
  guarderia: {
    bpm: 100, root: 60, scale: MAJOR, steps: 6,
    parts: {
      A: [[1, "1 3 5 8 - 5"], [5, "7 - 5 2 - ."], [1, "3 5 8 10 - 8"], [5, "9 - 7 5 - ."], [4, "6 - 8 6 - 4"], [1, "5 - 8 5 - 3"], [5, "4 3 2 5 - 7"], [1, "8 - - . . ."]],
      B: [[4, "6 - 4 8 - 6"], [1, "5 - 3 8 - 5"], [2, "4 - 2 6 - 4"], [5, "5 - - 7 - ."], [4, "8 - 6 4 - 6"], [1, "8 - 5 3 - 5"], [5, "2 3 4 5 6 7"], [1, "8 - - . . ."]],
    },
    leads: ["caja", "marimba"],
    comp: { inst: "ukelele", g: 0.35, pattern: "0 . x . x ." },
    bass: "1 . . . . .", pad: 0.25,
    drums: { madera: "x..x.." },
    form: "iAB*b",
  },
  casa: {
    bpm: 80, root: 65, scale: MAJOR, steps: 8, swing: 0.28,
    parts: {
      A: [[1, "5 - . 3 5 - 6 ."], [6, "5 - 3 - 1 . . ."], [4, "4 - . 6 8 - 6 ."], [5, "5 - - . 4 2 . ."], [1, "3 - . 5 8 - 7 ."], [6, "6 - 5 - 3 . 5 ."], [2, "4 - 6 - 4 . 2 ."], [5, "2 - 1 - . . . ."]],
      B: [[4, "8 - 6 . 4 - 6 ."], [3, "7 - 5 . 3 - . ."], [2, "6 - 4 . 2 - 4 ."], [1, "5 - - - . . 3 ."], [4, "6 . 8 . 9 - 8 ."], [3, "7 - 5 - 7 . . ."], [5, "4 - 5 . 7 - 9 ."], [1, "8 - - - . . . ."]],
    },
    leads: ["piano", "kalimba"],
    comp: { inst: "ukelele", g: 0.35, pattern: "0 . x . . 2 x ." },
    bass: "1 . . . . 5 . .", pad: 0.4,
    drums: { bombo: "x....x..", madera: "..x...x." },
    form: "iAAB*bAB",
  },
  nana: {
    bpm: 56, root: 67, scale: MAJOR, steps: 6,
    parts: {
      A: [[1, "5 - 3 2 - 1"], [1, "3 - - - . ."], [4, "6 - 4 3 - 4"], [1, "5 - - - . ."], [5, "4 - 2 1 - 2"], [1, "3 - 5 8 - 5"], [5, "4 - 2 7, - 2"], [1, "1 - - - . ."]],
      B: [[4, "6 - - 8 - 6"], [1, "5 - - 3 - ."], [2, "4 - - 6 - 4"], [5, "2 - - - . ."], [4, "6 - - 8 - 6"], [6, "5 - - 3 - ."], [5, "2 - 3 4 - 2"], [1, "1 - - - . ."]],
    },
    leads: ["caja", "caja"],
    comp: { inst: "piano", g: 0.3, pattern: "0 . 1 2 . 1" },
    bass: "1 . . . . .", pad: 0.55,
    form: "iAABb",
  },
  juego: {
    bpm: 138, root: 72, scale: MAJOR, steps: 8,
    parts: {
      A: [[1, "1 3 5 3 8 - 5 3"], [1, "1 3 5 8 - . 5 ."], [4, "4 6 8 6 11 - 8 6"], [5, "9 - 7 - 5 . . ."], [1, "1 3 5 3 8 - 5 3"], [1, "10 9 8 5 - . 5 ."], [5, "7 9 7 5 4 5 4 2"], [1, "8 . 5 . 1 . . ."]],
      B: [[6, "6 . 8 . 10 - 8 ."], [4, "6 . 8 . 11 - 8 ."], [1, "5 . 8 . 10 - 8 ."], [5, "9 10 9 7 5 . . ."], [6, "6 . 8 . 10 - 8 ."], [4, "11 - 10 8 6 . 8 ."], [1, "10 9 8 5 8 . 10 ."], [5, "9 - - - . 5 6 7"]],
    },
    leads: ["chip", "marimba"],
    comp: { inst: "ukelele", g: 0.4, pattern: ". x . x . x . x" },
    bass: "1 . 1 . 5 . 1 .", pad: 0,
    drums: { bombo: "x...x...", caja: "..x...x.", platillo: "xxxxxxxx" },
    form: "AABAB*",
  },
  recuerdo: {
    bpm: 60, root: 69, scale: MINOR, steps: 8,
    parts: {
      A: [[1, "5 - - - 3 - 4 -"], [6, "5 - - - 8 - - -"], [3, "7 - - - 5 - 3 -"], [7, "4 - - - - - . ."], [1, "5 - - - 8 - 9 -"], [6, "10 - - - 8 - 6 -"], [4, "4 - - - 6 - 5 -"], [5, "5 - - - - - . ."]],
      B: [[6, "8 - - - 6 - 3 -"], [7, "7 - - - 4 - - -"], [3, "5 - - - 7 - 5 -"], [1, "3 - - - - - . ."], [6, "6 - - - 8 - 10 -"], [7, "9 - - - 7 - - -"], [4, "8 - 6 - 4 - 5 -"], [1, "1 - - - - - . ."]],
    },
    leads: ["piano", "flauta"],
    comp: { inst: "piano", g: 0.4, pattern: "0 . 1 . 2 . 1 ." },
    bass: "1 . . . . . . .", pad: 0.6,
    form: "iAB*b",
  },
};

/** De noche la misma canción se vuelve lenta, sin percusión y con caja de música. */
export function getTrack(id: TrackId, night: boolean): Track {
  const track = TRACKS[id];
  if (!night || id === "nana" || id === "juego" || id === "recuerdo") return track;
  return { ...track, bpm: track.bpm * 0.8, drums: undefined, leads: ["caja", "flauta"], pad: Math.max(0.5, track.pad), comp: { ...track.comp, g: track.comp.g * 0.6 } };
}

export interface Note {
  /** Segundos desde el comienzo del compás. */
  at: number;
  midi: number;
  d: number;
  g: number;
  inst: Instrument;
}

export interface Bar {
  length: number;
  notes: Note[];
  hits: Array<{ at: number; drum: Drum; g: number }>;
}

/** Cada parte dura ocho compases; la introducción y el respiro, cuatro. */
function locate(form: string, bar: number): { part: string; index: number; loop: number } {
  const sizes = [...form].map((c) => (c === "i" || c === "b" ? 4 : 8));
  const total = sizes.reduce((a, b) => a + b, 0);
  const loop = Math.floor(bar / total);
  let left = bar % total;
  for (let i = 0; i < sizes.length; i += 1) {
    if (left < sizes[i]) return { part: form[i], index: left, loop };
    left -= sizes[i];
  }
  return { part: "A", index: 0, loop };
}

/** Convierte un compás en notas con su instante. Es pura, salvo el azar que se le pase. */
export function composeBar(track: Track, bar: number, random: () => number = Math.random): Bar {
  const step = 30 / track.bpm;
  const { part, index, loop } = locate(track.form, bar);
  const when = (s: number) => s * step + (s % 2 && track.swing ? track.swing * step : 0);
  const degree = (n: number) => {
    const i = n - 1;
    const size = track.scale.length;
    return track.root + 12 * Math.floor(i / size) + track.scale[((i % size) + size) % size];
  };
  const resting = part === "i" || part === "b";
  const section = part === "B" ? "B" : "A";
  const [chord, melody] = track.parts[section][index];
  const notes: Note[] = [];

  if (!resting) {
    const varied = part === "*";
    const inst = track.leads[(varied ? 1 : 0) ^ (loop % 2)];
    const tokens = melody.split(" ");
    tokens.forEach((token, s) => {
      if (token === "." || token === "-") return;
      let held = 1;
      while (tokens[s + held] === "-") held += 1;
      const low = token.endsWith(",");
      const n = parseInt(token, 10);
      const at = when(s) + random() * 0.012;
      const g = (s === 0 ? 1 : 0.86) * (0.94 + random() * 0.12);
      const midi = degree(n) - (low ? 12 : 0);
      notes.push({ at, midi, d: held * step, g, inst });
      // La repetición lleva segunda voz.
      if (varied && s % 2 === 0) notes.push({ at, midi: degree(n - 2) - (low ? 12 : 0), d: held * step, g: g * 0.4, inst });
    });
  }

  const third = (k: number) => degree(chord + k * 2) - 12;
  const voicing = [third(0), third(1), third(2), third(0) + 12];
  track.comp.pattern.split(" ").forEach((c, s) => {
    if (c === ".") return;
    const g = track.comp.g * (0.85 + random() * 0.25);
    if (c === "x") voicing.slice(0, 3).forEach((midi, i) => notes.push({ at: when(s) + i * 0.012, midi, d: step * 1.4, g: g * 0.62, inst: track.comp.inst }));
    else notes.push({ at: when(s), midi: voicing[Number(c)], d: step * 2, g, inst: track.comp.inst });
  });
  if (part !== "i" || index >= 2)
    track.bass.split(" ").forEach((b, s) => {
      if (b === ".") return;
      let midi = degree(chord + (b === "5" ? 4 : 0)) - 24;
      while (midi > 55) midi -= 12;
      while (midi < 38) midi += 12;
      notes.push({ at: when(s), midi, d: step * 2.4, g: 0.8, inst: "bajo" });
    });
  if (track.pad) voicing.slice(0, 3).forEach((midi) => notes.push({ at: 0, midi, d: track.steps * step, g: track.pad * 0.4, inst: "colchon" }));

  const hits: Bar["hits"] = [];
  if (track.drums && part !== "i")
    for (const [drum, pattern] of Object.entries(track.drums) as Array<[Drum, string]>) {
      if (part === "b" && drum !== "maraca" && drum !== "cascabel") continue;
      [...pattern].forEach((c, s) => c === "x" && hits.push({ at: when(s), drum, g: (s % 4 ? 0.6 : 0.8) * (0.85 + random() * 0.3) }));
    }
  return { length: track.steps * step, notes, hits };
}
