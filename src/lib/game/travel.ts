import { getWeather, type Weather } from "./calendar";
import { getSpecies } from "./species";
import type { Stage } from "./types";
import { isRainyWeather } from "./weather-effects";
import { HOME_ISLAND, isIsland, type IslandId } from "@/lib/world/island-list";

export const TRAVEL_BASE_COINS = 10;
export const TRAVEL_BASE_ENERGY = 12;
export const TRAVEL_BASE_HUNGER = 6;
export const TRAVEL_MIN_ENERGY = 15;
export const TRAVEL_FATIGUE_WINDOW_MS = 30 * 60_000;
export const TRAVEL_FATIGUE_HAPPINESS = 10;
export const TRAVEL_SICK_HEALTH = 15;
export const TRAVEL_RAIN_HYGIENE = 8;
export const TRAVEL_HARSH_ENERGY = 6;
export const TRAVEL_HARSH_SICK_HEALTH_THRESHOLD = 50;
export const TRAVEL_GOOD_WEATHER_HAPPINESS = 4;

/** Islas de entorno exigente (frío extremo o baja gravedad). */
export const HARSH_ISLANDS: ReadonlyArray<IslandId> = ["nieve", "luna"];
/** Aumento leve del gasto de energía/hambre al quedarse en una isla exigente ajena. */
export const ISLAND_HARSH_DRAIN_MULT = 1.12;
/** Pérdida leve de higiene por hora despierta bajo lluvia en isla ajena. */
export const ISLAND_RAIN_HYGIENE_DRAIN = 1.2;

export interface TravelSubject {
  status: string;
  stage: Stage;
  speciesId: string;
  island: IslandId | null;
  favoriteIsland: IslandId | null;
  isSleeping: boolean;
  isSick: boolean;
  energy: number;
  health: number;
  lastTravelAt?: Date | string | null;
  travelStreak?: number;
}

export interface TravelPreview {
  canTravel: boolean;
  blockedReason: string | null;
  coinsCost: number;
  energyCost: number;
  hungerCost: number;
  hygieneLoss: number;
  happinessDelta: number;
  discounted: boolean;
  isHome: boolean;
  isFavorite: boolean;
  rainy: boolean;
  harsh: boolean;
  fatigued: boolean;
  nextStreak: number;
  fatigueMinutesLeft: number;
  willSickenFromFatigue: boolean;
  willSickenFromHarsh: boolean;
}

export function getHomeIsland(speciesId: string): IslandId {
  if (speciesId === "egg") return "pradera";
  return HOME_ISLAND[getSpecies(speciesId).lineage];
}

export function isHarshIsland(island: IslandId): boolean {
  return HARSH_ISLANDS.includes(island);
}

export function getTravelWeather(day: string, island: IslandId): Weather {
  return getWeather(day, island);
}

export function previewTravel(
  pet: TravelSubject,
  destination: IslandId | string,
  weather: Weather | null,
  coins: number,
  now: Date
): TravelPreview {
  const validIsland = isIsland(destination);
  const home = getHomeIsland(pet.speciesId);
  const isHome = validIsland && destination === home;
  const isFavorite = validIsland && pet.favoriteIsland !== null && destination === pet.favoriteIsland;
  const discounted = isHome || isFavorite;

  const lastMs = pet.lastTravelAt
    ? pet.lastTravelAt instanceof Date
      ? pet.lastTravelAt.getTime()
      : Date.parse(pet.lastTravelAt)
    : Number.NaN;
  const elapsed = Number.isNaN(lastMs) ? Infinity : now.getTime() - lastMs;
  const activeStreak = elapsed >= 0 && elapsed < TRAVEL_FATIGUE_WINDOW_MS ? (pet.travelStreak ?? 0) : 0;
  const fatigueMinutesLeft =
    activeStreak > 0 ? Math.max(1, Math.ceil((TRAVEL_FATIGUE_WINDOW_MS - elapsed) / 60_000)) : 0;
  const nextStreak = activeStreak + 1;
  const fatigued = nextStreak >= 2;
  const willSickenFromFatigue = nextStreak >= 3;

  const coinsCost = discounted ? Math.round(TRAVEL_BASE_COINS / 2) : TRAVEL_BASE_COINS;
  const baseEnergy = discounted ? Math.round(TRAVEL_BASE_ENERGY / 2) : TRAVEL_BASE_ENERGY;
  const baseHunger = discounted ? Math.round(TRAVEL_BASE_HUNGER / 2) : TRAVEL_BASE_HUNGER;
  const rainy = Boolean(weather && isRainyWeather(weather));
  const harsh = Boolean(validIsland && isHarshIsland(destination) && !discounted);

  const hygieneLoss = rainy ? (discounted ? Math.round(TRAVEL_RAIN_HYGIENE / 2) : TRAVEL_RAIN_HYGIENE) : 0;
  const extraHarshEnergy = harsh ? TRAVEL_HARSH_ENERGY : 0;
  const energyCost = baseEnergy * (fatigued ? 2 : 1) + extraHarshEnergy;
  const hungerCost = baseHunger * (fatigued ? 2 : 1);
  const willSickenFromHarsh = harsh && pet.health < TRAVEL_HARSH_SICK_HEALTH_THRESHOLD;

  const goodWeather =
    Boolean(weather) &&
    !rainy &&
    !harsh &&
    (weather === "sol" || weather === "arcoiris" || weather === "estrellas" || weather === "aurora");
  const happinessDelta = (goodWeather ? TRAVEL_GOOD_WEATHER_HAPPINESS : 0) - (fatigued ? TRAVEL_FATIGUE_HAPPINESS : 0);

  let blockedReason: string | null = null;
  if (pet.status !== "alive") {
    blockedReason = "Ahora no puede viajar.";
  } else if (pet.stage === "egg") {
    blockedReason = "Un huevo no puede viajar todavía. Espera a que nazca.";
  } else if (!validIsland) {
    blockedReason = "Esa isla no existe.";
  } else if (pet.island === destination) {
    blockedReason = "Ya estáis en esta isla.";
  } else if (pet.isSleeping) {
    blockedReason = "Shh... está durmiendo y no puede viajar.";
  } else if (pet.isSick) {
    blockedReason = "Está enferma. Cúrala antes de viajar.";
  } else if (pet.energy < TRAVEL_MIN_ENERGY) {
    blockedReason = `Está demasiado cansada para viajar (necesita al menos ${TRAVEL_MIN_ENERGY} de energía).`;
  } else if (coins < coinsCost) {
    blockedReason = `Necesitas ${coinsCost} monedas para el pasaje.`;
  }

  return {
    canTravel: blockedReason === null,
    blockedReason,
    coinsCost,
    energyCost,
    hungerCost,
    hygieneLoss,
    happinessDelta,
    discounted,
    isHome,
    isFavorite,
    rainy,
    harsh,
    fatigued,
    nextStreak,
    fatigueMinutesLeft,
    willSickenFromFatigue,
    willSickenFromHarsh,
  };
}
