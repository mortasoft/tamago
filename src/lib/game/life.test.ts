import { describe, expect, it } from "vitest";
import { dayKey, EVENTS, eventClaimKey, getEvent, getSeason, getWeather } from "./calendar";
import { coinsForGame, FOOD_IDS, ITEMS, ITEMS_BY_ID } from "./items";
import { addBond, BOND_PER_DAY, canGraduate, canLayEgg, GRADUATION, NEST } from "./lifecycle";
import { ACHIEVEMENTS, getDailyMissions } from "./missions";
import { inheritGenes, makePersonality } from "./personality";
import { applyGraduate, applyItem, applyPetting, applyTravel, simulatePet } from "./simulation";
import type { PetState, UserSettings } from "./types";

const NOW = new Date("2026-05-10T18:00:00Z");
const settings: UserSettings = { timezone: "UTC", sleepStartHour: 22, sleepEndHour: 7, shellTheme: "sakura", soundEnabled: false, difficulty: "normal" };
const adult = (over: Partial<PetState> = {}): PetState => ({
  id: "p", userId: "u", name: "Kira", speciesId: "conejo_miel", stage: "adult", status: "alive",
  hunger: 90, happiness: 90, hygiene: 90, energy: 90, health: 100, poopCount: 0, isSick: false, sickSince: null,
  isSleeping: false, lightsOff: false, starvingSince: null, level: 9, xp: 0, eggProgress: 100, pendingEvolutionSpeciesId: null,
  careMistakes: 0, mealsFed: 0, snacksFed: 0, snackStreak: 0, overfeedCount: 0, gamesPlayed: 0, gamesWon: 0, poopsCleaned: 0, medicinesGiven: 0,
  careScoreSum: 90, careScoreTicks: 1, bornAt: NOW, hatchedAt: NOW, stageUpdatedAt: NOW, lastSimulatedAt: NOW, lastPoopAt: NOW,
  pausedAt: null, totalPausedSeconds: 0, diedAt: null, deathCause: null,
  stageActiveMinutes: GRADUATION.minutes, extremeMinutes: 0, bond: 80, bondToday: 0, bondDay: "",
  trait: "curiosa", favoriteFood: "sushi", dislikedFood: "queso", favoriteIsland: "playa",
  discoveries: [], palette: "normal", island: null, hat: null, eggsLaid: 0, lastEggMinutes: 0, nestEgg: false,
  generation: 1, parentName: null, graduatedAt: null, ...over,
});

describe("graduación", () => {
  it("no basta con ser adulta: pide tiempo, vínculo, cuidado y salud", () => {
    expect(canGraduate(adult())).toBe(true);
    expect(canGraduate(adult({ stageActiveMinutes: 60 }))).toBe(false);
    expect(canGraduate(adult({ bond: 20 }))).toBe(false);
    expect(canGraduate(adult({ careScoreSum: 30 }))).toBe(false);
    expect(canGraduate(adult({ isSick: true }))).toBe(false);
    expect(canGraduate(adult({ stage: "teen" }))).toBe(false);
  });
  it("nunca se gradúa sola y no deja un huevo olvidado", () => {
    const later = new Date(NOW.getTime() + 3 * 3_600_000);
    expect(simulatePet(adult(), settings, later).status).toBe("alive");
    expect(applyGraduate(adult({ nestEgg: true }), NOW).ok).toBe(false);
    expect(applyGraduate(adult(), NOW).pet.status).toBe("graduated");
  });
});

describe("huevos", () => {
  it("solo los pone una adulta viva, sana y feliz, como mucho dos veces", () => {
    expect(canLayEgg(adult())).toBe(true);
    expect(canLayEgg(adult({ status: "dead" }))).toBe(false);
    expect(canLayEgg(adult({ status: "paused" }))).toBe(false);
    expect(canLayEgg(adult({ isSick: true }))).toBe(false);
    expect(canLayEgg(adult({ happiness: 40 }))).toBe(false);
    expect(canLayEgg(adult({ eggsLaid: NEST.max, lastEggMinutes: 0 }))).toBe(false);
    expect(canLayEgg(adult({ eggsLaid: 1, lastEggMinutes: GRADUATION.minutes - 60 }))).toBe(false);
  });
  it("aparece en el nido con el paso del tiempo", () => {
    const pet = simulatePet(adult(), settings, new Date(NOW.getTime() + 20 * 60_000));
    expect(pet.nestEgg).toBe(true);
    expect(pet.eggsLaid).toBe(1);
  });
  it("hereda un solo rasgo o gusto y a veces un color raro", () => {
    let rare = 0;
    for (let i = 0; i < 4000; i += 1) {
      const genes = inheritGenes(adult());
      const passed = [genes.trait, genes.favoriteFood, genes.favoriteIsland].filter(Boolean);
      expect(passed).toHaveLength(1);
      if (genes.palette !== "normal") rare += 1;
    }
    expect(rare / 4000).toBeGreaterThan(0.21);
    expect(rare / 4000).toBeLessThan(0.29);
  });
});

describe("carácter y vínculo", () => {
  it("la misma semilla da siempre el mismo carácter y nunca odia su plato favorito", () => {
    for (let i = 0; i < 200; i += 1) {
      const p = makePersonality(`s${i}`);
      expect(p).toEqual(makePersonality(`s${i}`));
      expect(p.dislikedFood).not.toBe(p.favoriteFood);
      expect(FOOD_IDS).toContain(p.favoriteFood);
    }
  });
  it("una glotona pasa hambre antes que una tranquila", () => {
    const later = new Date(NOW.getTime() + 3 * 3_600_000);
    const hunger = (trait: PetState["trait"]) => simulatePet(adult({ trait }), settings, later).hunger;
    expect(hunger("glotona")).toBeLessThan(hunger("tranquila"));
  });
  it("el vínculo tiene tope diario", () => {
    let pet = adult({ bond: 0 });
    for (let i = 0; i < 200; i += 1) pet = applyPetting(pet, NOW).pet;
    expect(pet.bond).toBeLessThanOrEqual(BOND_PER_DAY);
    expect(addBond(pet, 5, new Date(NOW.getTime() + 86_400_000)).bond).toBeGreaterThan(pet.bond);
  });
  it("descubre su comida favorita y su isla al probarlas", () => {
    const fed = applyItem(adult({ hunger: 30 }), "sushi", NOW);
    expect(fed.ok).toBe(true);
    expect(fed.favorite).toBe(true);
    expect(fed.pet.discoveries).toContain("food");
    expect(applyTravel(adult(), "playa", NOW).pet.discoveries).toContain("island");
  });
});

describe("calendario", () => {
  it("Año Nuevo cruza de año con un solo regalo", () => {
    const event = getEvent("2026-12-31")!;
    expect(event.id).toBe("anio_nuevo");
    expect(getEvent("2027-01-03")!.id).toBe("anio_nuevo");
    expect(eventClaimKey(event, "2026-12-31")).toBe(eventClaimKey(event, "2027-01-03"));
    expect(eventClaimKey(event, "2027-12-31")).not.toBe(eventClaimKey(event, "2026-12-31"));
  });
  it("cada regalo existe y las estaciones cubren el año", () => {
    for (const e of EVENTS) expect(ITEMS_BY_ID[e.gift]?.kind).toBe("hat");
    expect(["2026-01-15", "2026-04-15", "2026-07-15", "2026-10-15"].map(getSeason)).toEqual(["invierno", "primavera", "verano", "otono"]);
  });
  it("el tiempo es el mismo para todos ese día y respeta la isla", () => {
    for (let d = 1; d < 29; d += 1) {
      const day = `2026-07-${String(d).padStart(2, "0")}`;
      expect(getWeather(day, "playa")).toBe(getWeather(day, "playa"));
      expect(["sol", "estrellas", "aurora"]).toContain(getWeather(day, "luna"));
    }
  });
  it("el día cambia según la zona horaria", () => {
    const at = new Date("2026-05-10T03:00:00Z");
    expect(dayKey(at, "UTC")).toBe("2026-05-10");
    expect(dayKey(at, "America/Mexico_City")).toBe("2026-05-09");
    expect(dayKey(at, "no/existe")).toBe("2026-05-10");
  });
});

describe("misiones y tienda", () => {
  it("da tres misiones distintas, estables durante el día", () => {
    const list = getDailyMissions("u1", "2026-05-10");
    expect(new Set(list.map((m) => m.id)).size).toBe(3);
    expect(getDailyMissions("u1", "2026-05-10")).toEqual(list);
  });
  it("ids únicos, precios positivos y más monedas por ganar", () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    // Solo lo que sale de las expediciones se queda sin precio.
    expect(ITEMS.every((i) => i.price > 0 || i.kind === "material" || i.craft)).toBe(true);
    expect(coinsForGame(true, 10)).toBeGreaterThan(coinsForGame(false, 10));
  });
});
