import type { TraitId } from "@/lib/game/personality";

/** Gestos que hace por su cuenta cuando nadie le pide nada. */
export type Habit =
  | "idle" | "look" | "sit" | "wave" | "peck" | "shake" | "cheer"
  | "fly" | "yawn" | "stretch" | "scratch" | "groom" | "dance" | "roll" | "sneeze" | "doze"
  | "beg" | "stomp" | "sulk";

/** 0 a gusto, 1 con ganas de jugar, 2 enfadada. */
export type Temper = 0 | 1 | 2;

const WEIGHTS: Partial<Record<Habit, number>> = {
  idle: 2.4, look: 2.6, sit: 2.4, wave: 1, peck: 0.7, shake: 0.4, cheer: 0.8,
  yawn: 0.7, stretch: 0.9, scratch: 0.9, groom: 1, dance: 0.9, roll: 0.7, sneeze: 0.35, doze: 0.4,
};
const TASTES: Record<TraitId, Partial<Record<Habit, number>>> = {
  juguetona: { fly: 1.5, dance: 2.4, roll: 2.4, cheer: 2, doze: 0.2, sit: 0.5 },
  dormilona: { fly: 0.5, yawn: 3, doze: 4, sit: 1.8, stretch: 1.6, dance: 0.4 },
  curiosa: { look: 2, peck: 2.4, scratch: 1.4, doze: 0.5 },
  timida: { groom: 2, sit: 1.6, look: 1.3, dance: 0.5, wave: 0.6 },
  glotona: { peck: 2.6, sit: 1.4, roll: 1.2 },
  tranquila: { sit: 2, stretch: 1.6, groom: 1.3, shake: 0.4 },
};
/** Con pocas fuerzas solo caben gestos tranquilos. */
const WEAK: Partial<Record<Habit, number>> = { idle: 3, look: 2, sit: 2.4, yawn: 0.8 };
const MOODY: Record<1 | 2, Partial<Record<Habit, number>>> = {
  1: { beg: 4, look: 1, sit: 1, idle: 0.8, stretch: 0.4 },
  2: { sulk: 4, stomp: 3, idle: 0.4 },
};

/** Cuánto dura cada gesto, en segundos. */
export const SECONDS: Record<Habit, [number, number]> = {
  idle: [1.2, 2.8], look: [1.4, 2.4], sit: [3.5, 6.5], wave: [2, 2], peck: [1.5, 1.5], shake: [0.8, 0.8], cheer: [1.1, 1.1],
  yawn: [2.2, 2.2], stretch: [2.2, 2.2], scratch: [1.7, 1.7], groom: [2.4, 3], dance: [3.2, 4.4], roll: [2.8, 3.4], sneeze: [1.3, 1.3], doze: [4.5, 7],
  fly: [4.5, 6.5], beg: [2.6, 2.6], stomp: [2.4, 2.4], sulk: [5, 8],
};

export interface HabitContext {
  /** Tiene alas y sabe usarlas. */
  flier?: boolean;
  trait: TraitId | null;
  temper: Temper;
  /** Enferma, triste, cansada o hambrienta. */
  weak: boolean;
  tired: boolean;
  night: boolean;
  last: string;
}

/** Elige el siguiente gesto sin repetir el anterior. `roll` va de 0 a 1. */
export function pickHabit(roll: number, c: HabitContext): Habit {
  const table = { ...(c.temper ? MOODY[c.temper] : c.weak ? WEAK : WEIGHTS) };
  if (c.flier && !c.weak && !c.temper) table.fly = 3.4;
  if (!c.temper) {
    const taste = c.trait ? TASTES[c.trait] : {};
    for (const key of Object.keys(table) as Habit[]) table[key]! *= taste[key] ?? 1;
    if (c.tired) Object.assign(table, { yawn: 4, doze: 3 });
    else if (c.night && !c.weak) {
      table.yawn! *= 3;
      table.doze! *= 3;
      table.dance! *= 0.4;
    }
  }
  delete table[c.last as Habit];
  const entries = Object.entries(table) as Array<[Habit, number]>;
  let left = Math.min(0.999999, Math.max(0, roll)) * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [habit, weight] of entries) if ((left -= weight) < 0) return habit;
  return entries[entries.length - 1][0];
}

/** Segundos sin que nadie juegue con ella hasta pedirlo y hasta enfadarse. */
export const ASKS_AFTER = 50;
export const SULKS_AFTER = 125;
const PATIENCE: Record<TraitId, number> = { juguetona: 0.7, glotona: 1, curiosa: 1, dormilona: 1.3, timida: 1.3, tranquila: 1.6 };

export function temperAfter(seconds: number, trait: TraitId | null): Temper {
  const patience = trait ? PATIENCE[trait] : 1;
  return seconds >= SULKS_AFTER * patience ? 2 : seconds >= ASKS_AFTER * patience ? 1 : 0;
}

/** Mimos que hacen falta para que se le pase el enfado. Jugar lo arregla a la primera. */
export const patsToForgive = (trait: TraitId | null) => (trait === "timida" ? 1 : 3);
