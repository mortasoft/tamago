import { describe, expect, it } from "vitest";
import {
  effectiveRareChance,
  getWeatherBonus,
  isRainyWeather,
  isRareWeather,
  RAIN_MUSHROOMS_PER_DAY,
  RARE_STARS_PER_DAY,
} from "./weather-effects";

describe("weather-effects", () => {
  it("classifies rare and rainy weathers", () => {
    expect(isRareWeather("arcoiris")).toBe(true);
    expect(isRareWeather("aurora")).toBe(true);
    expect(isRareWeather("estrellas")).toBe(true);
    expect(isRareWeather("sol")).toBe(false);
    expect(isRareWeather("lluvia")).toBe(false);
    expect(isRareWeather("nevada")).toBe(false);
    expect(isRareWeather("nubes")).toBe(false);
    expect(isRareWeather("niebla")).toBe(false);

    expect(isRainyWeather("lluvia")).toBe(true);
    expect(isRainyWeather("sol")).toBe(false);
    expect(isRainyWeather("aurora")).toBe(false);
  });

  it("doubles rare egg odds on rare weather and clamps at 0.95", () => {
    expect(effectiveRareChance(0.08, "sol")).toBeCloseTo(0.08);
    expect(effectiveRareChance(0.08, "lluvia")).toBeCloseTo(0.08);
    expect(effectiveRareChance(0.08, "arcoiris")).toBeCloseTo(0.16);
    expect(effectiveRareChance(0.5, "aurora")).toBe(0.95);
    expect(effectiveRareChance(0.8, "estrellas")).toBe(0.95);
  });

  it("returns gameplay bonuses for rare, rainy, and clear weather", () => {
    const rare = getWeatherBonus("aurora");
    expect(rare.xpMultiplier).toBe(2);
    expect(rare.rareChanceMultiplier).toBe(2);
    expect(rare.forageKind).toBe("star");
    expect(rare.forageDailyCap).toBe(RARE_STARS_PER_DAY);
    expect(rare.extraMinigameCoins).toBeGreaterThan(0);
    expect(rare.hasPuddles).toBe(false);
    expect(rare.badgeLabel).toBeTruthy();

    const rain = getWeatherBonus("lluvia");
    expect(rain.xpMultiplier).toBe(1);
    expect(rain.hasPuddles).toBe(true);
    expect(rain.forageKind).toBe("mushroom");
    expect(rain.forageDailyCap).toBe(RAIN_MUSHROOMS_PER_DAY);
    expect(rain.setasExtraCoins).toBeGreaterThan(0);
    expect(rain.setasScoreBonus).toBeGreaterThan(0);
    expect(rain.badgeLabel).toBeTruthy();

    const clear = getWeatherBonus("sol");
    expect(clear.xpMultiplier).toBe(1);
    expect(clear.hasPuddles).toBe(false);
    expect(clear.forageKind).toBeNull();
    expect(clear.badgeLabel).toBeNull();
  });
});
