import { describe, expect, it } from "vitest";
import { applyTravel, simulatePet } from "./simulation";
import {
  TRAVEL_BASE_COINS,
  TRAVEL_BASE_ENERGY,
  TRAVEL_BASE_HUNGER,
  TRAVEL_FATIGUE_WINDOW_MS,
  TRAVEL_HARSH_ENERGY,
  TRAVEL_RAIN_HYGIENE,
  previewTravel,
} from "./travel";
import type { PetState, UserSettings } from "./types";

const SETTINGS: UserSettings = {
  timezone: "UTC",
  sleepStartHour: 23,
  sleepEndHour: 7,
  shellTheme: "sakura",
  soundEnabled: true,
  difficulty: "normal",
};

function makePet(overrides: Partial<PetState> = {}): PetState {
  const now = new Date("2026-06-15T12:00:00Z");
  return {
    id: "pet-travel",
    userId: "user-1",
    name: "Mochi",
    speciesId: "pato", // linaje aves -> hogar = playa
    stage: "child",
    status: "alive",
    hunger: 85,
    happiness: 80,
    hygiene: 90,
    energy: 80,
    health: 90,
    poopCount: 0,
    isSick: false,
    sickSince: null,
    isSleeping: false,
    lightsOff: false,
    starvingSince: null,
    level: 5,
    xp: 0,
    eggProgress: 100,
    pendingEvolutionSpeciesId: null,
    careMistakes: 0,
    mealsFed: 5,
    snacksFed: 2,
    snackStreak: 0,
    overfeedCount: 0,
    gamesPlayed: 2,
    gamesWon: 1,
    poopsCleaned: 2,
    medicinesGiven: 0,
    careScoreSum: 100,
    careScoreTicks: 1,
    bornAt: new Date("2026-06-10T12:00:00Z"),
    hatchedAt: new Date("2026-06-10T12:05:00Z"),
    stageUpdatedAt: new Date("2026-06-12T12:00:00Z"),
    lastSimulatedAt: now,
    lastPoopAt: now,
    pausedAt: null,
    totalPausedSeconds: 0,
    diedAt: null,
    deathCause: null,
    stageActiveMinutes: 120,
    extremeMinutes: 0,
    bond: 20,
    bondToday: 0,
    bondDay: "2026-06-15",
    trait: "juguetona",
    favoriteFood: "pastel",
    dislikedFood: "sopa",
    favoriteIsland: "bosque",
    discoveries: ["island"],
    palette: "normal",
    island: "pradera",
    lastTravelAt: null,
    travelStreak: 0,
    hat: null,
    eggsLaid: 0,
    lastEggMinutes: 0,
    nestEgg: false,
    generation: 1,
    parentName: null,
    graduatedAt: null,
    ...overrides,
  };
}

describe("consecuencias de viajar entre islas", () => {
  const now = new Date("2026-06-15T12:00:00Z");

  it("bloquea el viaje en etapa huevo, durmiendo, enferma, con poca energía o sin monedas", () => {
    expect(applyTravel(makePet({ stage: "egg", speciesId: "egg_aves" }), "playa", now, { coins: 50 }).ok).toBe(false);
    expect(applyTravel(makePet({ isSleeping: true }), "bosque", now, { coins: 50 }).ok).toBe(false);
    expect(applyTravel(makePet({ isSick: true }), "bosque", now, { coins: 50 }).ok).toBe(false);
    expect(applyTravel(makePet({ energy: 10 }), "bosque", now, { coins: 50 }).ok).toBe(false);
    expect(applyTravel(makePet({ island: "playa" }), "pradera", now, { coins: 5 }).ok).toBe(false);
  });

  it("cobra costo base a una isla normal y mitad hacia isla hogar o favorita", () => {
    // Isla normal: pradera (desde playa)
    const normal = applyTravel(makePet({ island: "playa" }), "pradera", now, { weather: "nubes", coins: 50 });
    expect(normal.ok).toBe(true);
    expect(normal.coinsCost).toBe(TRAVEL_BASE_COINS);
    expect(normal.pet.energy).toBe(80 - TRAVEL_BASE_ENERGY);
    expect(normal.pet.hunger).toBe(85 - TRAVEL_BASE_HUNGER);

    // Isla favorita: bosque (desde pradera) -> mitad
    const fav = applyTravel(makePet({ island: "pradera" }), "bosque", now, { weather: "nubes", coins: 50 });
    expect(fav.ok).toBe(true);
    expect(fav.coinsCost).toBe(TRAVEL_BASE_COINS / 2);
    expect(fav.pet.energy).toBe(80 - TRAVEL_BASE_ENERGY / 2);
    expect(fav.pet.hunger).toBe(85 - TRAVEL_BASE_HUNGER / 2);

    // Isla hogar de aves: playa (desde pradera) -> mitad
    const home = applyTravel(makePet({ island: "pradera" }), "playa", now, { weather: "nubes", coins: 50 });
    expect(home.ok).toBe(true);
    expect(home.coinsCost).toBe(TRAVEL_BASE_COINS / 2);
    expect(home.pet.energy).toBe(80 - TRAVEL_BASE_ENERGY / 2);
  });

  it("escala el mareo de viaje dentro de 30 min y enferma en el 3.er viaje seguido", () => {
    const t0 = new Date("2026-06-15T12:00:00Z");
    const t1 = new Date(t0.getTime() + 5 * 60_000);
    const t2 = new Date(t0.getTime() + 10 * 60_000);

    const r1 = applyTravel(makePet({ island: "playa" }), "pradera", t0, { weather: "nubes", coins: 100 });
    expect(r1.ok).toBe(true);
    expect(r1.pet.travelStreak).toBe(1);
    expect(r1.pet.isSick).toBe(false);

    // 2.º viaje en 5 min: doble cansancio y -10 ánimo
    const r2 = applyTravel({ ...r1.pet, energy: 80, hunger: 85, happiness: 80 }, "playa", t1, { weather: "nubes", coins: 100 });
    expect(r2.ok).toBe(true);
    expect(r2.pet.travelStreak).toBe(2);
    expect(r2.pet.energy).toBe(80 - TRAVEL_BASE_ENERGY); // playa es hogar (6) × 2 = 12
    expect(r2.pet.happiness).toBe(70);
    expect(r2.pet.isSick).toBe(false);

    // 3.er viaje en 10 min: enferma por mareo
    const r3 = applyTravel({ ...r2.pet, energy: 80, hunger: 85, health: 90 }, "pradera", t2, { weather: "nubes", coins: 100 });
    expect(r3.ok).toBe(true);
    expect(r3.pet.travelStreak).toBe(3);
    expect(r3.pet.isSick).toBe(true);
    expect(r3.pet.health).toBe(75);
    expect(r3.pet.careMistakes).toBe(1);

    // Después de 30 min se reinicia la racha de fatiga
    const afterRest = new Date(t2.getTime() + TRAVEL_FATIGUE_WINDOW_MS + 60_000);
    const preview = previewTravel({ ...r3.pet, isSick: false }, "playa", "nubes", 100, afterRest);
    expect(preview.fatigued).toBe(false);
    expect(preview.nextStreak).toBe(1);
  });

  it("aplica efectos de lluvia, clima extremo (Nieve/Luna) y resfrío con salud baja", () => {
    // Lluvia en isla normal: -8 higiene
    const rainy = applyTravel(makePet({ island: "playa" }), "pradera", now, { weather: "lluvia", coins: 50 });
    expect(rainy.ok).toBe(true);
    expect(rainy.pet.hygiene).toBe(90 - TRAVEL_RAIN_HYGIENE);

    // Nieve ajena: energía base + extra de clima extremo
    const snow = applyTravel(makePet({ island: "playa" }), "nieve", now, { weather: "nubes", coins: 50 });
    expect(snow.ok).toBe(true);
    expect(snow.pet.energy).toBe(80 - (TRAVEL_BASE_ENERGY + TRAVEL_HARSH_ENERGY));
    expect(snow.pet.isSick).toBe(false);

    // Luna ajena con salud < 50: se resfría
    const weakLuna = applyTravel(makePet({ island: "playa", health: 40 }), "luna", now, { weather: "nubes", coins: 50 });
    expect(weakLuna.ok).toBe(true);
    expect(weakLuna.pet.isSick).toBe(true);
  });

  it("drena energía y hambre ligeramente más rápido al quedarse en una isla extrema ajena", () => {
    const start = new Date("2026-06-15T12:00:00Z");
    const twoHoursLater = new Date("2026-06-15T14:00:00Z");

    const inPradera = simulatePet(makePet({ island: "pradera", lastSimulatedAt: start, lastPoopAt: start }), SETTINGS, twoHoursLater);
    const inNieve = simulatePet(makePet({ island: "nieve", lastSimulatedAt: start, lastPoopAt: start }), SETTINGS, twoHoursLater);

    expect(inNieve.energy).toBeLessThan(inPradera.energy);
    expect(inNieve.hunger).toBeLessThan(inPradera.hunger);
  });
});
