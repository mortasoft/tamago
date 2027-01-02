import type { PetRow, UserRow } from "@/db/schema";
import { isIsland } from "@/lib/world/island-list";
import { isDifficulty } from "./pace";
import { graduationRequirements, nestRequirements } from "./lifecycle";
import { isPalette, isTrait, makePersonality, type DiscoveryId } from "./personality";
import {
  evaluatePushAlerts,
  getCareAverage,
  xpForNextLevel,
} from "./simulation";
import type {
  PetDTO,
  PetState,
  PetStatus,
  ShellTheme,
  Stage,
  UserPublic,
  UserSettings,
} from "./types";

export const VALID_SHELL_THEMES: ShellTheme[] = [
  "sakura",
  "cyber",
  "matcha",
  "midnight",
  "solar",
  "crystal",
];

export function rowToPetState(row: PetRow): PetState {
  // Las mascotas creadas antes de tener carácter lo reciben de su propio id.
  const born = makePersonality(row.id);
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    speciesId: row.speciesId,
    stage: row.stage as Stage,
    status: row.status as PetStatus,
    hunger: row.hunger,
    happiness: row.happiness,
    hygiene: row.hygiene,
    energy: row.energy,
    health: row.health,
    poopCount: row.poopCount,
    isSick: row.isSick,
    sickSince: row.sickSince ? new Date(row.sickSince) : null,
    isSleeping: row.isSleeping,
    lightsOff: row.lightsOff,
    starvingSince: row.starvingSince ? new Date(row.starvingSince) : null,
    level: row.level,
    xp: row.xp,
    eggProgress: row.eggProgress,
    pendingEvolutionSpeciesId: row.pendingEvolutionSpeciesId ?? null,
    careMistakes: row.careMistakes,
    mealsFed: row.mealsFed,
    snacksFed: row.snacksFed,
    snackStreak: row.snackStreak,
    overfeedCount: row.overfeedCount,
    gamesPlayed: row.gamesPlayed,
    gamesWon: row.gamesWon,
    poopsCleaned: row.poopsCleaned,
    medicinesGiven: row.medicinesGiven,
    careScoreSum: row.careScoreSum,
    careScoreTicks: row.careScoreTicks,
    bornAt: new Date(row.bornAt),
    hatchedAt: row.hatchedAt ? new Date(row.hatchedAt) : null,
    stageUpdatedAt: new Date(row.stageUpdatedAt),
    lastSimulatedAt: new Date(row.lastSimulatedAt),
    lastPoopAt: new Date(row.lastPoopAt),
    pausedAt: row.pausedAt ? new Date(row.pausedAt) : null,
    totalPausedSeconds: row.totalPausedSeconds,
    diedAt: row.diedAt ? new Date(row.diedAt) : null,
    deathCause: row.deathCause ?? null,
    stageActiveMinutes: row.stageActiveMinutes,
    extremeMinutes: row.extremeMinutes,
    bond: row.bond,
    bondToday: row.bondToday,
    bondDay: row.bondDay,
    trait: isTrait(row.trait) ? row.trait : born.trait,
    favoriteFood: row.favoriteFood || born.favoriteFood,
    dislikedFood: row.dislikedFood || born.dislikedFood,
    favoriteIsland: isIsland(row.favoriteIsland) ? row.favoriteIsland : born.favoriteIsland,
    discoveries: row.discoveries ? (row.discoveries.split(",") as DiscoveryId[]) : [],
    palette: isPalette(row.palette) ? row.palette : "normal",
    island: isIsland(row.island) ? row.island : null,
    lastTravelAt: row.lastTravelAt ? new Date(row.lastTravelAt) : null,
    travelStreak: row.travelStreak,
    hat: row.hat,
    eggsLaid: row.eggsLaid,
    lastEggMinutes: row.lastEggMinutes,
    nestEgg: row.nestEgg,
    generation: row.generation,
    parentName: row.parentName,
    graduatedAt: row.graduatedAt ? new Date(row.graduatedAt) : null,
  };
}

export function petStateToDTO(pet: PetState, now = new Date()): PetDTO {
  const known = (what: DiscoveryId) => pet.discoveries.includes(what);
  const endRef = pet.diedAt ?? pet.graduatedAt ?? now;
  const activeMs = Math.max(
    0,
    endRef.getTime() - pet.bornAt.getTime() - pet.totalPausedSeconds * 1000
  );
  const ageDays = Math.floor(activeMs / 86_400_000);

  return {
    id: pet.id,
    userId: pet.userId,
    name: pet.name,
    speciesId: pet.speciesId,
    stage: pet.stage,
    status: pet.status,
    hunger: pet.hunger,
    happiness: pet.happiness,
    hygiene: pet.hygiene,
    energy: pet.energy,
    health: pet.health,
    poopCount: pet.poopCount,
    isSick: pet.isSick,
    sickSince: pet.sickSince ? pet.sickSince.toISOString() : null,
    isSleeping: pet.isSleeping,
    lightsOff: pet.lightsOff,
    starvingSince: pet.starvingSince ? pet.starvingSince.toISOString() : null,
    level: pet.level,
    xp: pet.xp,
    xpForNextLevel: xpForNextLevel(pet.level),
    eggProgress: pet.eggProgress,
    pendingEvolutionSpeciesId: pet.pendingEvolutionSpeciesId,
    careMistakes: pet.careMistakes,
    mealsFed: pet.mealsFed,
    snacksFed: pet.snacksFed,
    snackStreak: pet.snackStreak,
    overfeedCount: pet.overfeedCount,
    gamesPlayed: pet.gamesPlayed,
    gamesWon: pet.gamesWon,
    poopsCleaned: pet.poopsCleaned,
    medicinesGiven: pet.medicinesGiven,
    careScoreSum: pet.careScoreSum,
    careScoreTicks: pet.careScoreTicks,
    bornAt: pet.bornAt.toISOString(),
    hatchedAt: pet.hatchedAt ? pet.hatchedAt.toISOString() : null,
    stageUpdatedAt: pet.stageUpdatedAt.toISOString(),
    lastSimulatedAt: pet.lastSimulatedAt.toISOString(),
    lastPoopAt: pet.lastPoopAt.toISOString(),
    pausedAt: pet.pausedAt ? pet.pausedAt.toISOString() : null,
    totalPausedSeconds: pet.totalPausedSeconds,
    diedAt: pet.diedAt ? pet.diedAt.toISOString() : null,
    deathCause: pet.deathCause,
    stageActiveMinutes: pet.stageActiveMinutes,
    extremeMinutes: pet.extremeMinutes,
    bond: pet.bond,
    trait: known("trait") ? pet.trait : null,
    favoriteFood: known("food") ? pet.favoriteFood : null,
    dislikedFood: known("dislike") ? pet.dislikedFood : null,
    favoriteIsland: known("island") ? pet.favoriteIsland : null,
    palette: pet.palette,
    island: pet.island,
    lastTravelAt: pet.lastTravelAt ? pet.lastTravelAt.toISOString() : null,
    travelStreak: pet.travelStreak ?? 0,
    hat: pet.hat,
    eggsLaid: pet.eggsLaid,
    nestEgg: pet.nestEgg,
    generation: pet.generation,
    parentName: pet.parentName,
    graduation: graduationRequirements(pet),
    nextEgg: nestRequirements(pet),
    ageDays,
    careAverage: Math.round(getCareAverage(pet)),
    activeAlerts: evaluatePushAlerts(pet),
  };
}

export function rowToUserSettings(row: UserRow): UserSettings {
  const theme = VALID_SHELL_THEMES.includes(row.shellTheme as ShellTheme)
    ? (row.shellTheme as ShellTheme)
    : "sakura";
  return {
    timezone: row.timezone,
    sleepStartHour: row.sleepStartHour,
    sleepEndHour: row.sleepEndHour,
    shellTheme: theme,
    soundEnabled: row.soundEnabled,
    difficulty: isDifficulty(row.difficulty) ? row.difficulty : "normal",
  };
}

export function rowToUserPublic(row: UserRow): UserPublic {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatarUrl ?? null,
    ...rowToUserSettings(row),
  };
}
