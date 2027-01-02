import type { Difficulty } from "./pace";
import { isInNightSchedule } from "./simulation";
import type { PetState, UserSettings } from "./types";

/** A partir de cuánto tiempo fuera se cuenta lo que ha pasado. */
export const AWAY_MINUTES = 180;

const STATS = ["hunger", "happiness", "hygiene", "energy", "health"] as const;
export type AwayStat = (typeof STATS)[number];
type Stats = Record<AwayStat, number>;

/** Cómo estaba la última vez que el jugador la vio. */
export interface Seen extends Stats {
  at: string;
  poops: number;
  sick: boolean;
  evolve: boolean;
  nest: boolean;
}

export interface AwayDTO {
  petId: string;
  /** Identifica la ausencia: el momento en que se fue. */
  since: string;
  minutes: number;
  sleptHours: number;
  before: Stats;
  after: Stats;
  poops: number;
  fellSick: boolean;
  canEvolve: boolean;
  laidEgg: boolean;
}

const stats = (from: Stats): Stats => Object.fromEntries(STATS.map((k) => [k, Math.round(from[k])])) as Stats;

export function takeSeen(pet: PetState, now: Date): Seen {
  return { at: now.toISOString(), ...stats(pet), poops: pet.poopCount, sick: pet.isSick, evolve: Boolean(pet.pendingEvolutionSpeciesId), nest: pet.nestEgg };
}

export function parseSeen(raw: string | null | undefined): Seen | null {
  if (!raw) return null;
  try {
    const seen = JSON.parse(raw) as Seen | null;
    return seen && Number.isFinite(Date.parse(seen.at)) && STATS.every((k) => Number.isFinite(seen[k])) ? seen : null;
  } catch {
    return null;
  }
}

/** Lo que ha pasado desde entonces, o null si no hay nada que contar. */
export function awaySummary(
  seen: Seen | null,
  pet: PetState | null,
  settings: Pick<UserSettings, "timezone" | "sleepStartHour" | "sleepEndHour"> & { difficulty?: Difficulty },
  now: Date
): AwayDTO | null {
  if (!seen || !pet || pet.status !== "alive" || pet.stage === "egg") return null;
  const start = Date.parse(seen.at);
  const minutes = Math.floor((now.getTime() - start) / 60_000);
  if (minutes < AWAY_MINUTES) return null;
  // Con un cuarto de hora de precisión sobra, y dos semanas es lo máximo que se simula.
  let slept = 0;
  for (let m = 0; m < Math.min(minutes, 14 * 1440); m += 15) {
    if (isInNightSchedule(new Date(start + m * 60_000), settings.timezone, settings.sleepStartHour, settings.sleepEndHour)) slept += 15;
  }
  return {
    petId: pet.id,
    since: seen.at,
    minutes,
    sleptHours: Math.round(slept / 60),
    before: stats(seen),
    after: stats(pet),
    poops: Math.max(0, pet.poopCount - seen.poops),
    fellSick: pet.isSick && !seen.sick,
    canEvolve: Boolean(pet.pendingEvolutionSpeciesId) && !seen.evolve,
    laidEgg: pet.nestEgg && !seen.nest,
  };
}
