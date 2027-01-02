import type { Difficulty } from "./pace";
import type { IslandId } from "@/lib/world/island-list";
import type { EventId } from "./calendar";
import type { DailyChallenger } from "./challenger";
import type { DiscoveryId, PaletteId, TraitId } from "./personality";
import type { TrickBook } from "./tricks";

export type Stage = "egg" | "baby" | "child" | "teen" | "adult";

export type LineageId =
  | "aves"
  | "conejos"
  | "roedores"
  | "cachorros"
  | "clasica"
  | "dragones"
  | "hadas"
  | "pelea"
  | "fantasma";

export type EggLineageChoice = "random" | LineageId;

export type PetStatus = "alive" | "paused" | "dead" | "graduated";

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
  /** Le queda poca salud: puede morir. */
  | "danger"
  | "egg_ready"
  | "evolution_ready"
  | "nest_egg"
  | "graduation_ready";

export type IslandGameType = "fruta" | "pesca" | "setas" | "trineo" | "luna";
export type MiniGameType = "direction" | "catch" | "rps" | IslandGameType;

export type PetActionType =
  | "warm_egg"
  | "hatch"
  | "feed_meal"
  | "feed_snack"
  | "clean"
  | "heal"
  | "toggle_lights"
  | "toggle_pause"
  | "evolve"
  | "pet"
  | "travel"
  | "use_item"
  | "equip"
  | "collect_egg"
  | "trick"
  | "friend"
  | "graduate"
  | "splash_puddle";

export interface UserSettings {
  timezone: string;
  sleepStartHour: number;
  sleepEndHour: number;
  shellTheme: ShellTheme;
  soundEnabled: boolean;
  difficulty: Difficulty;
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
  overfeedCount: number;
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
  /** Minutos vividos en la etapa actual, sin contar la Guardería. */
  stageActiveMinutes: number;
  /** Minutos seguidos vividos en Extremo, sin contar la Guardería. */
  extremeMinutes: number;
  /** Cariño acumulado, de 0 a 100. */
  bond: number;
  bondToday: number;
  bondDay: string;
  trait: TraitId;
  favoriteFood: string;
  dislikedFood: string;
  favoriteIsland: IslandId;
  /** Gustos que el jugador ya ha descubierto. */
  discoveries: DiscoveryId[];
  palette: PaletteId;
  /** Isla donde vive ahora; null si nunca ha viajado. */
  island: IslandId | null;
  lastTravelAt?: Date | null;
  travelStreak?: number;
  hat: string | null;
  eggsLaid: number;
  /** Minuto de la etapa en que puso el último huevo. */
  lastEggMinutes: number;
  /** Hay un huevo en el nido esperando a que lo recojan. */
  nestEgg: boolean;
  generation: number;
  parentName: string | null;
  graduatedAt: Date | null;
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
  overfeedCount: number;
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
  stageActiveMinutes: number;
  extremeMinutes: number;
  bond: number;
  /** Los gustos sin descubrir llegan como null. */
  trait: TraitId | null;
  favoriteFood: string | null;
  dislikedFood: string | null;
  favoriteIsland: IslandId | null;
  palette: PaletteId;
  island: IslandId | null;
  lastTravelAt: string | null;
  travelStreak: number;
  hat: string | null;
  eggsLaid: number;
  nestEgg: boolean;
  generation: number;
  parentName: string | null;
  graduation: Requirement[];
  nextEgg: Requirement[];
  ageDays: number;
  careAverage: number;
  activeAlerts: AlertType[];
}

/** Condición con su avance, para que el jugador sepa qué falta. */
export interface Requirement {
  id: string;
  label: string;
  value: number;
  goal: number;
  done: boolean;
}

export interface MissionDTO {
  id: string;
  label: string;
  goal: number;
  progress: number;
  coins: number;
  claimed: boolean;
}

export interface StoredEggDTO {
  id: string;
  speciesId: string;
  palette: PaletteId;
  origin: "herencia" | "tienda" | "expedicion";
  parentName: string | null;
  generation: number;
}

export interface ResidentDTO {
  id: string;
  name: string;
  speciesId: string;
  palette: PaletteId;
  trait: TraitId;
  island: IslandId;
  /** Ratos que ha jugado con tus mascotas. */
  friendship: number;
  level: number;
  generation: number;
  bornAt: string;
  graduatedAt: string;
  /** Expedición en curso o recién terminada, hasta que la recibas. */
  trip: { island: IslandId; returnsAt: string } | null;
}

export interface DecorDTO {
  island: IslandId;
  slot: number;
  itemId: string;
}

export interface WishDTO {
  active: {
    kind: string;
    target: string | null;
    label: string;
  } | null;
  completedToday: number;
  maxPerDay: number;
  nextWishAt: string | null;
  streak: number;
  streakGoal: number;
}

export interface TreasureEntryDTO {
  id: string;
  island: IslandId;
  name: string;
  rarity: "comun" | "raro" | "legendario";
  condition: "any" | "day" | "night" | "rain" | "rare";
  icon: string;
  color: string;
  hint: string;
  found: boolean;
  count: number;
  firstFoundAt: string | null;
}

export interface TreasureCollectionDTO {
  entries: TreasureEntryDTO[];
  foundCount: number;
  totalCount: number;
  dailyFoundByIsland: Record<string, number>;
  dailyCap: number;
}

/** Todo lo que pertenece al jugador y no a una mascota concreta. */
export interface ProgressDTO {
  coins: number;
  day: string;
  event: { id: EventId; name: string; gift: string; claimed: boolean } | null;
  missions: MissionDTO[];
  bonus: { coins: number; ready: boolean; claimed: boolean };
  achievements: MissionDTO[];
  inventory: Record<string, number>;
  eggs: StoredEggDTO[];
  decor: DecorDTO[];
  residents: ResidentDTO[];
  /** Puntos de práctica por mascota. */
  tricks: Record<string, TrickBook>;
  /** Página del diario más reciente sin leer. */
  diary: { petId: string; day: string } | null;
  /** Mensajes de visitas sin leer. */
  mail: number;
  challenger: DailyChallenger & { doneToday: boolean };
  weatherForage: {
    mushrooms: number;
    mushroomsMax: number;
    stars: number;
    starsMax: number;
  };
  wish: WishDTO;
  treasures: TreasureCollectionDTO;
}

export interface AlbumEntryDTO {
  id: string;
  kind: "nacer" | "evolucionar" | "huevo" | "graduar" | "foto" | "postal";
  petName: string;
  speciesId: string;
  palette: PaletteId;
  createdAt: string;
  hasImage: boolean;
  /** Solo en las postales. */
  island: IslandId | null;
}

export interface DiaryEntryDTO {
  petId: string;
  petName: string;
  day: string;
  stage: Stage;
  speciesId: string;
  palette: PaletteId;
  /** Una frase por línea. */
  text: string;
  unread: boolean;
}

export interface VisitNoteDTO {
  id: string;
  from: string;
  petName: string | null;
  speciesId: string | null;
  palette: PaletteId;
  text: string;
  createdAt: string;
  unread: boolean;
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
  /** Para despedirla tal como era y donde estaba. */
  palette: PaletteId;
  hat: string | null;
  island: IslandId | null;
}
