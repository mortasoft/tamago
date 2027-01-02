import { describe, expect, it } from "vitest";
import {
  applyCleanPoop,
  applyConfirmEvolution,
  applyFeed,
  applyHatchEgg,
  applyHeal,
  applyItem,
  applyMinigameResult,
  applySplashPuddle,
  applyToggleLights,
  applyTogglePause,
  applyWarmEgg,
  computeNextEvolution,
  evaluatePushAlerts,
  isInNightSchedule,
  MAX_SNACK_STREAK,
  simulatePet,
} from "./simulation";
import { EGG_SPECIES_BY_ID, SPECIES_CATALOG } from "./species";
import { ANIMAL_SPRITES } from "./animal-sprites";
import { FANTASY_SPRITES } from "./fantasy-sprites";
import { ELEMENTAL_SPRITES } from "./elemental-sprites";
import { CREATURE_SPRITES } from "./sprites";
import { makePersonality } from "./personality";
import type { PetState, UserSettings } from "./types";

const BASE_SETTINGS: UserSettings = {
  timezone: "UTC",
  sleepStartHour: 22,
  sleepEndHour: 7,
  shellTheme: "sakura",
  soundEnabled: true, difficulty: "normal",
};

function makePet(overrides: Partial<PetState> = {}): PetState {
  const baseDate = new Date("2026-05-01T12:00:00Z");
  return {
    id: "pet-1",
    userId: "user-1",
    name: "Mochi",
    speciesId: "egg",
    stage: "egg",
    status: "alive",
    hunger: 85,
    happiness: 85,
    hygiene: 100,
    energy: 100,
    health: 100,
    poopCount: 0,
    isSick: false,
    sickSince: null,
    isSleeping: false,
    lightsOff: false,
    starvingSince: null,
    level: 1,
    xp: 0,
    eggProgress: 0,
    pendingEvolutionSpeciesId: null,
    careMistakes: 0,
    mealsFed: 0,
    snacksFed: 0,
    snackStreak: 0,
    overfeedCount: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    poopsCleaned: 0,
    medicinesGiven: 0,
    careScoreSum: 100,
    careScoreTicks: 1,
    bornAt: baseDate,
    hatchedAt: null,
    stageUpdatedAt: baseDate,
    lastSimulatedAt: baseDate,
    lastPoopAt: baseDate,
    pausedAt: null,
    totalPausedSeconds: 0,
    diedAt: null,
    deathCause: null,
    stageActiveMinutes: 0, extremeMinutes: 0,
    bond: 0,
    bondToday: 0,
    bondDay: "",
    ...makePersonality("pet-1", { trait: "timida" }),
    discoveries: [],
    palette: "normal",
    island: null,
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

describe("simulation engine", () => {
  it("contains exactly 80 evolvable species across 9 lineages", () => {
    expect(SPECIES_CATALOG).toHaveLength(80);
    expect(SPECIES_CATALOG.filter((s) => s.stage === "baby")).toHaveLength(9);
    expect(SPECIES_CATALOG.filter((s) => s.stage === "child")).toHaveLength(19);
    expect(SPECIES_CATALOG.filter((s) => s.stage === "teen")).toHaveLength(20);
    expect(SPECIES_CATALOG.filter((s) => s.stage === "adult")).toHaveLength(32);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "aves")).toHaveLength(8);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "conejos")).toHaveLength(8);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "roedores")).toHaveLength(8);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "cachorros")).toHaveLength(8);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "clasica")).toHaveLength(16);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "dragones")).toHaveLength(8);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "hadas")).toHaveLength(8);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "pelea")).toHaveLength(8);
    expect(SPECIES_CATALOG.filter((s) => s.lineage === "fantasma")).toHaveLength(8);
  });

  it("has valid 16x16 sprites and palette keys for every species and egg", () => {
    const allSprites = { ...CREATURE_SPRITES, ...ANIMAL_SPRITES, ...ELEMENTAL_SPRITES, ...FANTASY_SPRITES };
    for (const species of SPECIES_CATALOG) {
      const def = allSprites[species.id];
      expect(def, `missing sprite for ${species.id}`).toBeDefined();
      expect(def.frames).toHaveLength(2);
      for (const frame of def.frames) {
        expect(frame, `bad height for ${species.id}`).toHaveLength(16);
        for (const row of frame) {
          expect(row, `bad width for ${species.id}: "${row}"`).toHaveLength(16);
          for (const ch of row) {
            if (ch !== ".") {
              expect(def.palette[ch], `missing palette key "${ch}" in ${species.id}`).toBeDefined();
            }
          }
        }
      }
    }
    for (const egg of Object.values(EGG_SPECIES_BY_ID)) {
      const def = allSprites[egg.id];
      expect(def, `missing sprite for egg ${egg.id}`).toBeDefined();
      for (const key of ["O", "W", "S", "P", "B", "Y"]) {
        expect(def.palette[key], `missing egg palette key "${key}" in ${egg.id}`).toBeDefined();
      }
    }
  });

  it("incubates egg passively in ~90s and accelerates with warm_egg", () => {
    const start = new Date("2026-05-01T12:00:00Z");
    let pet = makePet({ bornAt: start, lastSimulatedAt: start });

    const warmed = applyWarmEgg(pet, start);
    expect(warmed.ok).toBe(true);
    expect(warmed.pet.eggProgress).toBe(20);

    pet = simulatePet(warmed.pet, BASE_SETTINGS, new Date(start.getTime() + 45_000));
    expect(pet.eggProgress).toBe(70);

    pet = simulatePet(pet, BASE_SETTINGS, new Date(start.getTime() + 90_000));
    expect(pet.eggProgress).toBe(100);
    expect(evaluatePushAlerts(pet)).toContain("egg_ready");

    const hatched = applyHatchEgg(pet, new Date(start.getTime() + 95_000));
    expect(hatched.ok).toBe(true);
    expect(hatched.pet.stage).toBe("baby");
    expect(hatched.pet.speciesId).toBe("pipo");
    expect(hatched.unlockedSpeciesId).toBe("pipo");
  });

  it("detects midnight-crossing night schedules correctly", () => {
    expect(
      isInNightSchedule(new Date("2026-05-01T23:30:00Z"), "UTC", 22, 7)
    ).toBe(true);
    expect(
      isInNightSchedule(new Date("2026-05-02T03:00:00Z"), "UTC", 22, 7)
    ).toBe(true);
    expect(
      isInNightSchedule(new Date("2026-05-02T07:00:00Z"), "UTC", 22, 7)
    ).toBe(false);
    expect(
      isInNightSchedule(new Date("2026-05-02T14:00:00Z"), "UTC", 22, 7)
    ).toBe(false);
  });

  it("protects sleeping pets at night from dying or pooping", () => {
    const start = new Date("2026-05-01T22:00:00Z");
    const pet = makePet({
      stage: "baby",
      speciesId: "pipo",
      hunger: 30,
      energy: 20,
      health: 70,
      lastSimulatedAt: start,
      stageUpdatedAt: start,
      lastPoopAt: start,
    });

    const morning = simulatePet(pet, BASE_SETTINGS, new Date("2026-05-02T06:55:00Z"));
    expect(morning.status).toBe("alive");
    expect(morning.isSleeping).toBe(true);
    expect(morning.hunger).toBeGreaterThanOrEqual(25);
    expect(morning.energy).toBeGreaterThan(80);
    expect(morning.poopCount).toBe(0);
    expect(evaluatePushAlerts(morning)).toEqual([]);
  });

  it("freezes all stats when paused (Guardería)", () => {
    const start = new Date("2026-05-01T12:00:00Z");
    const alive = makePet({
      stage: "child",
      speciesId: "lumi",
      hunger: 60,
      happiness: 65,
      energy: 70,
      lastSimulatedAt: start,
      stageUpdatedAt: start,
      lastPoopAt: start,
    });

    const paused = applyTogglePause(alive, start).pet;
    expect(paused.status).toBe("paused");

    const later = simulatePet(
      paused,
      BASE_SETTINGS,
      new Date(start.getTime() + 48 * 3_600_000)
    );
    expect(later.status).toBe("paused");
    expect(later.hunger).toBe(60);
    expect(later.happiness).toBe(65);
    expect(later.totalPausedSeconds).toBe(48 * 3600);
    expect(evaluatePushAlerts(later)).toEqual([]);
  });

  it("accumulates poop, sickness and eventually dies if neglected", () => {
    const start = new Date("2026-05-01T07:00:00Z");
    const pet = makePet({
      stage: "baby",
      speciesId: "pipo",
      hunger: 85,
      hygiene: 100,
      health: 100,
      lastSimulatedAt: start,
      stageUpdatedAt: start,
      lastPoopAt: start,
    });

    const neglected = simulatePet(
      pet,
      BASE_SETTINGS,
      new Date(start.getTime() + 72 * 3_600_000)
    );
    expect(neglected.status).toBe("dead");
    expect(neglected.health).toBe(0);
    expect(neglected.deathCause).toBeTruthy();
    expect(neglected.diedAt).not.toBeNull();
  });

  it("feeds, cleans, heals and plays minigames properly", () => {
    const now = new Date("2026-05-01T12:00:00Z");
    let pet = makePet({
      stage: "baby",
      speciesId: "pipo",
      hunger: 30,
      happiness: 40,
      hygiene: 40,
      health: 50,
      poopCount: 2,
      isSick: true,
      lastSimulatedAt: now,
      stageUpdatedAt: now,
      lastPoopAt: now,
    });

    pet = applyFeed(pet, "meal", now).pet;
    expect(pet.hunger).toBe(58);
    expect(pet.mealsFed).toBe(1);

    const firstClean = applyCleanPoop(pet, now);
    expect(firstClean.ok).toBe(true);
    expect(firstClean.pet.poopCount).toBe(1);
    expect(firstClean.pet.poopsCleaned).toBe(1);
    expect(firstClean.pet.hygiene).toBe(65);

    const secondClean = applyCleanPoop(firstClean.pet, now);
    expect(secondClean.ok).toBe(true);
    expect(secondClean.pet.poopCount).toBe(0);
    expect(secondClean.pet.poopsCleaned).toBe(2);
    expect(secondClean.pet.hygiene).toBe(100);
    pet = secondClean.pet;

    pet = applyHeal(pet, now).pet;
    expect(pet.isSick).toBe(false);
    expect(pet.health).toBeGreaterThan(80);

    pet = applyMinigameResult(pet, "catch", true, 8, now).pet;
    expect(pet.gamesPlayed).toBe(1);
    expect(pet.gamesWon).toBe(1);
    expect(pet.happiness).toBeGreaterThan(50);
  });

  it("makes all 80 species reachable via evolution rules", () => {
    const now = new Date("2026-05-02T12:00:00Z");
    const reachable = new Set<string>();

    // Hatching all 9 thematic eggs + legacy egg
    for (const eggId of [
      "egg",
      "egg_clasica",
      "egg_aves",
      "egg_conejos",
      "egg_roedores",
      "egg_cachorros",
      "egg_dragones",
      "egg_hadas",
      "egg_pelea",
      "egg_fantasma",
    ]) {
      const hatched = applyHatchEgg(makePet({ speciesId: eggId, eggProgress: 100 }), now);
      expect(hatched.ok).toBe(true);
      if (hatched.unlockedSpeciesId) reachable.add(hatched.unlockedSpeciesId);
    }

    // Classic Child (3)
    const childExcellent = makePet({
      stage: "baby",
      speciesId: "pipo",
      level: 3,
      careMistakes: 0,
      careScoreSum: 95,
      careScoreTicks: 1,
    });
    const childNormal = makePet({
      stage: "baby",
      speciesId: "pipo",
      level: 3,
      careMistakes: 2,
      careScoreSum: 65,
      careScoreTicks: 1,
    });
    const childPoor = makePet({
      stage: "baby",
      speciesId: "pipo",
      level: 3,
      careMistakes: 5,
      careScoreSum: 40,
      careScoreTicks: 1,
    });
    for (const p of [childExcellent, childNormal, childPoor]) {
      const next = computeNextEvolution(p, 5);
      if (next) reachable.add(next);
    }

    // Classic Teen (4)
    const teenCases = [
      makePet({ stage: "child", speciesId: "lumi", level: 6, careMistakes: 0, careScoreSum: 90, gamesPlayed: 8, gamesWon: 6 }),
      makePet({ stage: "child", speciesId: "lumi", level: 6, careMistakes: 0, careScoreSum: 90, mealsFed: 10, gamesPlayed: 1, snacksFed: 0 }),
      makePet({ stage: "child", speciesId: "lumi", level: 6, careMistakes: 0, careScoreSum: 85, snacksFed: 8, gamesPlayed: 0 }),
      makePet({ stage: "child", speciesId: "lumi", level: 6, careMistakes: 5, careScoreSum: 40 }),
    ];
    for (const p of teenCases) {
      const next = computeNextEvolution(p, 15);
      if (next) reachable.add(next);
    }

    // Classic Adult (8)
    const adultCases = [
      makePet({ stage: "teen", speciesId: "chispa", level: 10, careMistakes: 0, careScoreSum: 95, gamesPlayed: 10, gamesWon: 8 }), // drako
      makePet({ stage: "teen", speciesId: "chispa", level: 10, careMistakes: 2, careScoreSum: 65, gamesPlayed: 10, gamesWon: 5 }), // ignis
      makePet({ stage: "teen", speciesId: "nubea", level: 10, careMistakes: 0, careScoreSum: 95, mealsFed: 5, poopsCleaned: 8 }), // axol
      makePet({ stage: "teen", speciesId: "nubea", level: 10, careMistakes: 0, careScoreSum: 95, mealsFed: 10, poopsCleaned: 2 }), // nimbo
      makePet({ stage: "teen", speciesId: "nubea", level: 10, careMistakes: 2, careScoreSum: 65, mealsFed: 10, gamesPlayed: 0 }), // buhos
      makePet({ stage: "teen", speciesId: "bubu", level: 10, careMistakes: 0, careScoreSum: 90, snacksFed: 10, gamesPlayed: 0 }), // slime_rey
      makePet({ stage: "teen", speciesId: "umbra", level: 10, careMistakes: 5, careScoreSum: 40, mealsFed: 6, snacksFed: 0, gamesPlayed: 0 }), // sombro
      makePet({ stage: "teen", speciesId: "umbra", level: 10, careMistakes: 5, careScoreSum: 40, snacksFed: 8, gamesPlayed: 0 }), // mapache
    ];
    for (const p of adultCases) {
      const next = computeNextEvolution(p, 30);
      if (next) reachable.add(next);
    }

    // 8 Branching Lineages: aves, conejos, roedores, cachorros, dragones, hadas, pelea, fantasma
    const animalLineages = [
      { baby: "pollito", child: "pato", teen: "gallina" },
      { baby: "gazapo", child: "conejo_miel", teen: "conejo_nieve" },
      { baby: "ratoncito", child: "hamster", teen: "erizo" },
      { baby: "cachorrito", child: "perrito_shiba", teen: "gatito_calico" },
      { baby: "dragoncito", child: "draco_brasa", teen: "draco_jade" },
      { baby: "hadita", child: "petalo", teen: "hada_rocio" },
      { baby: "punos", child: "karatekin", teen: "sumoko" },
      { baby: "fantasmin", child: "linternin", teen: "velita" },
    ];
    for (const { baby, child, teen } of animalLineages) {
      const profiles: Partial<PetState>[] = [
        { stage: "baby", speciesId: baby, level: 3, careMistakes: 0, careScoreSum: 95 },
        { stage: "baby", speciesId: baby, level: 3, careMistakes: 5, careScoreSum: 40 },
        { stage: "child", speciesId: child, level: 6, gamesPlayed: 10, gamesWon: 6 },
        { stage: "child", speciesId: child, level: 6, mealsFed: 10 },
        { stage: "teen", speciesId: teen, level: 10, careMistakes: 0, careScoreSum: 95, gamesPlayed: 10, gamesWon: 8 },
        { stage: "teen", speciesId: teen, level: 10, careMistakes: 0, careScoreSum: 95, mealsFed: 10 },
        { stage: "teen", speciesId: teen, level: 10, careMistakes: 2, careScoreSum: 65, snacksFed: 10 },
        { stage: "teen", speciesId: teen, level: 10, careMistakes: 2, careScoreSum: 65, mealsFed: 10 },
        { stage: "teen", speciesId: teen, level: 10, careMistakes: 5, careScoreSum: 40, mealsFed: 10 },
      ];
      for (const p of profiles) {
        const next = computeNextEvolution(makePet({ ...p, careScoreTicks: 1 }), 48);
        if (next) reachable.add(next);
      }
    }

    for (const species of SPECIES_CATALOG) {
      expect(reachable.has(species.id), `${species.id} unreachable`).toBe(true);
    }

    const evoPet = makePet({
      stage: "baby",
      speciesId: "pipo",
      pendingEvolutionSpeciesId: "lumi",
    });
    const confirmed = applyConfirmEvolution(evoPet, now);
    expect(confirmed.ok).toBe(true);
    expect(confirmed.pet.stage).toBe("child");
    expect(confirmed.pet.speciesId).toBe("lumi");
    expect(confirmed.unlockedSpeciesId).toBe("lumi");
  });

  it("resets care per stage but keeps style history when evolving", () => {
    const { pet } = applyConfirmEvolution(
      makePet({
        stage: "baby",
        speciesId: "pipo",
        pendingEvolutionSpeciesId: "grum",
        careMistakes: 5,
        careScoreSum: 400,
        careScoreTicks: 10,
        gamesPlayed: 8,
        gamesWon: 6,
      }),
      new Date("2026-05-02T12:00:00Z")
    );
    expect(pet.careMistakes).toBe(0);
    expect(pet.careScoreSum / pet.careScoreTicks).toBe(100);
    expect(pet.gamesPlayed).toBe(8);
    expect(computeNextEvolution({ ...pet, level: 6 }, 12)).toBe("chispa");
  });

  it("warns on first overfeed when full, causes sickness on second, and refuses while sick & full", () => {
    const now = new Date("2026-05-01T12:00:00Z");

    // 1st overfeed attempt (meal when full): warns without XP/bond
    const fullPet = makePet({ stage: "baby", speciesId: "pipo", hunger: 98, happiness: 90, health: 100, bond: 20, xp: 10 });
    const warnRes = applyFeed(fullPet, "meal", now);
    expect(warnRes.ok).toBe(true);
    expect(warnRes.overfed).toBe("warn");
    expect(warnRes.pet.overfeedCount).toBe(1);
    expect(warnRes.pet.isSick).toBe(false);
    expect(warnRes.pet.mealsFed).toBe(0);
    expect(warnRes.pet.xp).toBe(10);
    expect(warnRes.pet.bond).toBe(20);

    // 2nd overfeed attempt (snack when still full): sick with strong penalty
    const sickRes = applyFeed(warnRes.pet, "snack", now);
    expect(sickRes.ok).toBe(true);
    expect(sickRes.overfed).toBe("sick");
    expect(sickRes.pet.isSick).toBe(true);
    expect(sickRes.pet.sickSince).not.toBeNull();
    expect(sickRes.pet.overfeedCount).toBe(2);
    expect(sickRes.pet.careMistakes).toBe(1);
    expect(sickRes.pet.health).toBe(75);
    expect(sickRes.pet.happiness).toBe(65);
    expect(sickRes.pet.bond).toBe(14);
    expect(sickRes.pet.snacksFed).toBe(0);
    expect(sickRes.pet.xp).toBe(10);

    // 3rd attempt while sick & full: refused without consuming backpack item
    const refusedMeal = applyFeed(sickRes.pet, "meal", now);
    expect(refusedMeal.ok).toBe(false);
    const refusedItem = applyItem(sickRes.pet, "sushi", now);
    expect(refusedItem.ok).toBe(false);

    // Healing clears sickness and resets overfeedCount
    const healed = applyHeal(sickRes.pet, now);
    expect(healed.ok).toBe(true);
    expect(healed.pet.isSick).toBe(false);
    expect(healed.pet.overfeedCount).toBe(0);

    // Backpack food also triggers overfeed warning & consumes item (ok: true)
    const itemWarn = applyItem(fullPet, "sushi", now);
    expect(itemWarn.ok).toBe(true);
    expect(itemWarn.overfed).toBe("warn");
    expect(itemWarn.pet.overfeedCount).toBe(1);

    // Warning resets once hunger drops below 85 during simulation
    const later = simulatePet(
      itemWarn.pet,
      BASE_SETTINGS,
      new Date(now.getTime() + 3 * 3_600_000)
    );
    expect(later.hunger).toBeLessThan(85);
    expect(later.overfeedCount).toBe(0);

    // 3 snacks in a row allowed when not full, 4th refused until meal/play/sleep
    let pet = makePet({ stage: "baby", speciesId: "pipo", hunger: 40, happiness: 20 });
    for (let i = 0; i < MAX_SNACK_STREAK; i += 1) {
      const res = applyFeed(pet, "snack", now);
      expect(res.ok).toBe(true);
      pet = res.pet;
    }
    expect(pet.snackStreak).toBe(MAX_SNACK_STREAK);
    const fourth = applyFeed(pet, "snack", now);
    expect(fourth.ok).toBe(false);
    expect(fourth.pet.snacksFed).toBe(MAX_SNACK_STREAK);
    expect(fourth.pet.xp).toBe(pet.xp);

    // Reset via meal
    const afterMeal = applyFeed({ ...pet, hunger: 50 }, "meal", now);
    expect(afterMeal.ok).toBe(true);
    expect(afterMeal.pet.snackStreak).toBe(0);

    // Reset via minigame
    const afterGame = applyMinigameResult(pet, "rps", true, 3, now);
    expect(afterGame.ok).toBe(true);
    expect(afterGame.pet.snackStreak).toBe(0);

    // Reset via nap (lights off)
    const afterNap = applyToggleLights(pet, BASE_SETTINGS, now);
    expect(afterNap.ok).toBe(true);
    expect(afterNap.pet.snackStreak).toBe(0);
  });

  it("refuses clean when spotless and heal when healthy without granting XP", () => {
    const now = new Date("2026-05-01T12:00:00Z");
    const cleanPet = makePet({
      stage: "baby",
      speciesId: "pipo",
      poopCount: 0,
      hygiene: 100,
      health: 95,
      xp: 20,
    });
    const cleanRes = applyCleanPoop(cleanPet, now);
    expect(cleanRes.ok).toBe(false);
    expect(cleanRes.pet.xp).toBe(20);
    expect(cleanRes.pet.poopsCleaned).toBe(0);

    const healRes = applyHeal(cleanPet, now);
    expect(healRes.ok).toBe(false);
    expect(healRes.pet.xp).toBe(20);
    expect(healRes.pet.medicinesGiven).toBe(0);
  });

  it("lets awake pets splash in rain puddles (+happiness, -hygiene, +bond)", () => {
    const now = new Date("2026-05-01T12:00:00Z");
    const pet = makePet({
      stage: "child",
      speciesId: "lumi",
      happiness: 60,
      hygiene: 80,
      bond: 5,
    });
    const res = applySplashPuddle(pet, now);
    expect(res.ok).toBe(true);
    expect(res.pet.happiness).toBe(67);
    expect(res.pet.hygiene).toBe(74);
    expect(res.pet.bond).toBeGreaterThan(5);

    const sleeping = applySplashPuddle({ ...pet, isSleeping: true }, now);
    expect(sleeping.ok).toBe(false);

    const egg = applySplashPuddle(makePet({ stage: "egg", speciesId: "egg" }), now);
    expect(egg.ok).toBe(false);
  });

  it("doubles minigame XP when xpMultiplier is 2", () => {
    const now = new Date("2026-05-01T12:00:00Z");
    const pet = makePet({
      stage: "child",
      speciesId: "lumi",
      happiness: 70,
      energy: 90,
      xp: 0,
      level: 1,
    });
    const base = applyMinigameResult(pet, "fruta", true, 5, now);
    const boosted = applyMinigameResult(pet, "fruta", true, 5, now, { xpMultiplier: 2 });
    expect(base.ok).toBe(true);
    expect(boosted.ok).toBe(true);
    // base: 28 + 10 = 38 XP (level 1, 38 xp); boosted: 76 XP -> level 2 (60 XP) + 16 xp
    expect(base.pet.level).toBe(1);
    expect(base.pet.xp).toBe(38);
    expect(boosted.pet.level).toBe(2);
    expect(boosted.pet.xp).toBe(16);
    expect(boosted.message).toContain("+76 XP (×2)");
  });
});
