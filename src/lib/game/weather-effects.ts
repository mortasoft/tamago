import type { Weather } from "./calendar";

export const RARE_WEATHERS: ReadonlyArray<Weather> = [
  "arcoiris",
  "aurora",
  "estrellas",
];

export const RAIN_MUSHROOMS_PER_DAY = 3;
export const RARE_STARS_PER_DAY = 3;
export const RARE_MINIGAME_EXTRA_COINS = 4;
export const RAIN_SETAS_EXTRA_COINS = 3;
export const RAIN_SETAS_SCORE_BONUS = 2;
export const NEW_EGG_BASE_RARE_CHANCE = 0.08;
export const PUDDLE_SPLASH_HAPPINESS = 7;
export const PUDDLE_SPLASH_HYGIENE = -6;

export type ForageKind = "mushroom" | "star";

export function isRareWeather(weather: Weather): boolean {
  return RARE_WEATHERS.includes(weather);
}

export function isRainyWeather(weather: Weather): boolean {
  return weather === "lluvia";
}

export function effectiveRareChance(base: number, weather: Weather): number {
  const scaled = isRareWeather(weather) ? base * 2 : base;
  return Math.min(0.95, Math.max(0, scaled));
}

export interface WeatherBonus {
  weather: Weather;
  xpMultiplier: number;
  rareChanceMultiplier: number;
  extraMinigameCoins: number;
  setasExtraCoins: number;
  setasScoreBonus: number;
  hasPuddles: boolean;
  forageKind: ForageKind | null;
  forageDailyCap: number;
  badgeLabel: string | null;
  badgeHint: string | null;
}

export function getWeatherBonus(weather: Weather): WeatherBonus {
  if (isRareWeather(weather)) {
    return {
      weather,
      xpMultiplier: 2,
      rareChanceMultiplier: 2,
      extraMinigameCoins: RARE_MINIGAME_EXTRA_COINS,
      setasExtraCoins: 0,
      setasScoreBonus: 0,
      hasPuddles: false,
      forageKind: "star",
      forageDailyCap: RARE_STARS_PER_DAY,
      badgeLabel: "×2 XP · Raros ×2",
      badgeHint: "Doble XP en minijuegos, estrellas para recoger y doble suerte en huevos.",
    };
  }
  if (isRainyWeather(weather)) {
    return {
      weather,
      xpMultiplier: 1,
      rareChanceMultiplier: 1,
      extraMinigameCoins: 0,
      setasExtraCoins: RAIN_SETAS_EXTRA_COINS,
      setasScoreBonus: RAIN_SETAS_SCORE_BONUS,
      hasPuddles: true,
      forageKind: "mushroom",
      forageDailyCap: RAIN_MUSHROOMS_PER_DAY,
      badgeLabel: "Charcos y setas",
      badgeHint: "Toca charcos para chapotear, recoge setas y suma extra en Setas saltarinas.",
    };
  }
  return {
    weather,
    xpMultiplier: 1,
    rareChanceMultiplier: 1,
    extraMinigameCoins: 0,
    setasExtraCoins: 0,
    setasScoreBonus: 0,
    hasPuddles: false,
    forageKind: null,
    forageDailyCap: 0,
    badgeLabel: null,
    badgeHint: null,
  };
}
