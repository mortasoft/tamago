export type Stage = "egg" | "baby" | "child" | "teen" | "adult";

export type LineageId = "aves" | "conejos" | "roedores" | "cachorros" | "clasica";

export type EggLineageChoice = "random" | LineageId;

export type PetStatus = "alive" | "paused" | "dead";

export type ShellTheme =
  | "sakura"
  | "cyber"
  | "matcha"
  | "midnight"
  | "solar"
  | "crystal";

export type AlertType =
  | "hunger"
  | "poop"
  | "sick"
  | "egg_ready"
  | "evolution_ready";

export type MiniGameType = "direction" | "catch" | "rps";

export type PetActionType =
  | "warm_egg"
  | "hatch"
  | "feed_meal"
  | "feed_snack"
  | "clean"
  | "heal"
  | "toggle_lights"
  | "toggle_pause"
  | "evolve";

export interface UserSettings {
  timezone: string;
  sleepStartHour: number;
  sleepEndHour: number;
  shellTheme: ShellTheme;
  soundEnabled: boolean;
}

export interface UserPublic extends UserSettings {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

export interface PetState {
  id: string;
  userId: string;
  name: string;
  speciesId: string;
  stage: Stage;
  status: PetStatus;
  hunger: number;
  happiness: number;
  hygiene: number;
  energy: number;
  health: number;
  poopCount: number;
  isSick: boolean;
  sickSince: Date | null;
  isSleeping: boolean;
  lightsOff: boolean;
  starvingSince: Date | null;
  level: number;
  xp: number;
  eggProgress: number;
  pendingEvolutionSpeciesId: string | null;
  careMistakes: number;
  mealsFed: number;
  snacksFed: number;
  snackStreak: number;
  gamesPlayed: number;
  gamesWon: number;
  poopsCleaned: number;
  medicinesGiven: number;
  careScoreSum: number;
  careScoreTicks: number;
  bornAt: Date;
  hatchedAt: Date | null;
  stageUpdatedAt: Date;
  lastSimulatedAt: Date;
  lastPoopAt: Date;
  pausedAt: Date | null;
  totalPausedSeconds: number;
  diedAt: Date | null;
  deathCause: string | null;
}

export interface PetDTO {
  id: string;
  userId: string;
  name: string;
  speciesId: string;
  stage: Stage;
  status: PetStatus;
  hunger: number;
  happiness: number;
  hygiene: number;
  energy: number;
  health: number;
  poopCount: number;
  isSick: boolean;
  sickSince: string | null;
  isSleeping: boolean;
  lightsOff: boolean;
  starvingSince: string | null;
  level: number;
  xp: number;
  xpForNextLevel: number;
  eggProgress: number;
  pendingEvolutionSpeciesId: string | null;
  careMistakes: number;
  mealsFed: number;
  snacksFed: number;
  snackStreak: number;
  gamesPlayed: number;
  gamesWon: number;
  poopsCleaned: number;
  medicinesGiven: number;
  careScoreSum: number;
  careScoreTicks: number;
  bornAt: string;
  hatchedAt: string | null;
  stageUpdatedAt: string;
  lastSimulatedAt: string;
  lastPoopAt: string;
  pausedAt: string | null;
  totalPausedSeconds: number;
  diedAt: string | null;
  deathCause: string | null;
  ageDays: number;
  careAverage: number;
  activeAlerts: AlertType[];
}

export interface SpeciesDef {
  id: string;
  name: string;
  stage: Stage;
  lineage: LineageId;
  title: string;
  description: string;
  hint: string;
  primaryColor: string;
  accentColor: string;
  element: string;
  order: number;
}

export interface BestiaryEntryDTO extends SpeciesDef {
  unlocked: boolean;
  unlockedAt: string | null;
  timesObtained: number;
}

export interface MemorialEntryDTO {
  id: string;
  name: string;
  speciesId: string;
  speciesName: string;
  stage: Stage;
  level: number;
  daysLived: number;
  bornAt: string;
  diedAt: string;
  deathCause: string;
  careMistakes: number;
  gamesWon: number;
}
