import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GRADUATION } from "@/lib/game/lifecycle";
import { getSpecies } from "@/lib/game/species";
import type { PetState } from "@/lib/game/types";

const mockGetCurrentUser = vi.fn();
const mockGetSimulatedActivePet = vi.fn();
const mockPersistPetState = vi.fn();
const mockUnlockBestiarySpecies = vi.fn();
const mockGetProgress = vi.fn();
const mockWriteDiary = vi.fn();

const mockSelect = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockInsert = vi.fn();
const mockGetDb = vi.fn(() => ({
  select: mockSelect,
  update: mockUpdate,
  delete: mockDelete,
  insert: mockInsert,
}));

vi.mock("@/lib/auth", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/lib/pet-service", () => ({
  createNewEgg: vi.fn(),
  getSimulatedActivePet: (...args: unknown[]) => mockGetSimulatedActivePet(...args),
  persistPetState: (...args: unknown[]) => mockPersistPetState(...args),
  unlockBestiarySpecies: (...args: unknown[]) => mockUnlockBestiarySpecies(...args),
}));

vi.mock("@/lib/progress-service", () => ({
  getProgress: (...args: unknown[]) => mockGetProgress(...args),
}));

vi.mock("@/db", () => ({
  getDb: () => mockGetDb(),
}));

vi.mock("@/lib/diary-service", () => ({
  writeDiary: (...args: unknown[]) => mockWriteDiary(...args),
}));

import { POST } from "./route";

const NOW = new Date("2026-12-31T20:00:00Z");

const fakeUser = {
  id: "user-1",
  timezone: "UTC",
  sleepStartHour: 22,
  sleepEndHour: 7,
  shellTheme: "sakura",
  soundEnabled: true,
};

function makePet(overrides: Partial<PetState> = {}): PetState {
  return {
    id: "pet-1",
    userId: "user-1",
    name: "Kira",
    speciesId: "conejo_miel",
    stage: "adult",
    status: "alive",
    hunger: 90,
    happiness: 90,
    hygiene: 90,
    energy: 90,
    health: 100,
    poopCount: 0,
    isSick: false,
    sickSince: null,
    isSleeping: false,
    lightsOff: false,
    starvingSince: null,
    level: 10,
    xp: 0,
    eggProgress: 100,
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
    careScoreSum: 90,
    careScoreTicks: 1,
    bornAt: NOW,
    hatchedAt: NOW,
    stageUpdatedAt: NOW,
    lastSimulatedAt: NOW,
    lastPoopAt: NOW,
    pausedAt: null,
    totalPausedSeconds: 0,
    diedAt: null,
    deathCause: null,
    stageActiveMinutes: 42,
    extremeMinutes: 0,
    bond: 80,
    bondToday: 0,
    bondDay: "",
    trait: "curiosa",
    favoriteFood: "sushi",
    dislikedFood: "queso",
    favoriteIsland: "playa",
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

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost/api/dev/simulate", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function mockSelectReturning(rows: unknown[]) {
  const whereResult = Object.assign(Promise.resolve(rows), {
    limit: vi.fn().mockResolvedValue(rows),
  });
  mockSelect.mockReturnValueOnce({
    from: vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue(whereResult),
    }),
  });
}

function mockUpdateChain() {
  const where = vi.fn().mockResolvedValue(undefined);
  const set = vi.fn().mockReturnValue({ where });
  mockUpdate.mockReturnValue({ set });
  return { set, where };
}

function mockDeleteChain() {
  const where = vi.fn().mockResolvedValue(undefined);
  mockDelete.mockReturnValue({ where });
  return { where };
}

function mockInsertIgnoreChain() {
  const values = vi.fn().mockResolvedValue(undefined);
  const ignore = vi.fn().mockReturnValue({ values });
  mockInsert.mockReturnValue({ ignore });
  return { ignore, values };
}

describe("POST /api/dev/simulate (nest_egg)", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.clearAllMocks();
    mockGetCurrentUser.mockResolvedValue(fakeUser);
    mockPersistPetState.mockResolvedValue(undefined);
    mockGetProgress.mockResolvedValue({ coins: 40 });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("places an egg in the nest for an alive adult pet", async () => {
    const pet = makePet({ stage: "adult", nestEgg: false, eggsLaid: 0, stageActiveMinutes: 120 });
    mockGetSimulatedActivePet.mockResolvedValue(pet);

    const res = await POST(makeRequest({ mode: "nest_egg" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.pet.nestEgg).toBe(true);
    expect(data.pet.eggsLaid).toBe(1);
    expect(data.message).toBe("QA: ¡Huevo puesto en el nido!");
    expect(mockPersistPetState).toHaveBeenCalledTimes(1);
    expect(mockPersistPetState).toHaveBeenCalledWith(
      expect.objectContaining({
        nestEgg: true,
        eggsLaid: 1,
        lastEggMinutes: 120,
      })
    );
  });

  it("places an egg in the nest for a hatched non-adult pet", async () => {
    for (const [stage, speciesId] of [
      ["baby", "pollito"],
      ["teen", "gazapo"],
    ] as const) {
      vi.clearAllMocks();
      mockGetCurrentUser.mockResolvedValue(fakeUser);
      mockPersistPetState.mockResolvedValue(undefined);
      mockGetProgress.mockResolvedValue({ coins: 40 });
      const pet = makePet({ stage, speciesId, nestEgg: false, eggsLaid: 0, stageActiveMinutes: 15 });
      mockGetSimulatedActivePet.mockResolvedValue(pet);

      const res = await POST(makeRequest({ mode: "nest_egg" }));
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.ok).toBe(true);
      expect(data.pet.nestEgg).toBe(true);
      expect(data.pet.eggsLaid).toBe(1);
      expect(mockPersistPetState).toHaveBeenCalledWith(
        expect.objectContaining({
          nestEgg: true,
          eggsLaid: 1,
          lastEggMinutes: 15,
        })
      );
    }
  });

  it("rejects egg stage with 400 and does not persist", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet({ stage: "egg", speciesId: "egg" }));

    const res = await POST(makeRequest({ mode: "nest_egg" }));
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toBe("QA: El huevo todavía no ha nacido.");
    expect(mockPersistPetState).not.toHaveBeenCalled();
  });

  it("rejects paused pet with 400 and does not persist", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet({ status: "paused" }));

    const res = await POST(makeRequest({ mode: "nest_egg" }));
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toBe("QA: Saca a la mascota de la guardería para poner un huevo.");
    expect(mockPersistPetState).not.toHaveBeenCalled();
  });

  it("rejects when nest already has an egg with 400 and does not persist", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet({ nestEgg: true, eggsLaid: 1 }));

    const res = await POST(makeRequest({ mode: "nest_egg" }));
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toBe("QA: Ya hay un huevo en el nido.");
    expect(mockPersistPetState).not.toHaveBeenCalled();
  });

  it("rejects when eggsLaid reached tinyint limit (127) with 400 and does not persist", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet({ eggsLaid: 127, nestEgg: false }));

    const res = await POST(makeRequest({ mode: "nest_egg" }));
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toBe("QA: Límite técnico de huevos alcanzado.");
    expect(mockPersistPetState).not.toHaveBeenCalled();
  });

  it("returns 404 when there is no active pet", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(null);

    const res = await POST(makeRequest({ mode: "nest_egg" }));
    const data = await res.json();

    expect(res.status).toBe(404);
    expect(data.error).toBe("No hay mascota activa.");
    expect(mockPersistPetState).not.toHaveBeenCalled();
  });
});

describe("POST /api/dev/simulate (ready_graduate)", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.clearAllMocks();
    mockGetCurrentUser.mockResolvedValue(fakeUser);
    mockPersistPetState.mockResolvedValue(undefined);
    mockUnlockBestiarySpecies.mockResolvedValue(undefined);
    mockGetProgress.mockResolvedValue({ coins: 40 });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prepares an alive adult pet for graduation", async () => {
    const pet = makePet({
      stage: "adult",
      bond: 20,
      isSick: true,
      sickSince: NOW,
      health: 30,
      stageActiveMinutes: 10,
      careScoreSum: 20,
      careScoreTicks: 1,
      nestEgg: false,
    });
    mockGetSimulatedActivePet.mockResolvedValue(pet);

    const res = await POST(makeRequest({ mode: "ready_graduate" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.pet.graduation.length).toBeGreaterThan(0);
    expect(data.pet.graduation.every((r: { done: boolean }) => r.done)).toBe(true);
    expect(data.message).toBe("QA: ¡Lista para graduarse! Abre su ficha para celebrar.");
    expect(mockPersistPetState).toHaveBeenCalledWith(
      expect.objectContaining({
        stageActiveMinutes: GRADUATION.minutes,
        bond: 100,
        isSick: false,
        sickSince: null,
        health: 90,
        careScoreSum: 90,
        careScoreTicks: 1,
      })
    );
  });

  it("mentions collecting nest egg when pet has one", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet({ stage: "adult", nestEgg: true }));

    const res = await POST(makeRequest({ mode: "ready_graduate" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.message).toBe("QA: Lista para graduarse (recoge antes el huevo del nido).");
  });

  it("promotes a hatched non-adult pet to an adult of its lineage", async () => {
    const baby = makePet({ stage: "baby", speciesId: "pollito", level: 2, pendingEvolutionSpeciesId: "foo" });
    mockGetSimulatedActivePet.mockResolvedValue(baby);

    const res = await POST(makeRequest({ mode: "ready_graduate" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.pet.stage).toBe("adult");
    expect(data.pet.level).toBeGreaterThanOrEqual(10);
    expect(getSpecies(data.pet.speciesId).lineage).toBe("aves");
    expect(data.pet.graduation.every((r: { done: boolean }) => r.done)).toBe(true);
    expect(mockUnlockBestiarySpecies).toHaveBeenCalledWith(fakeUser.id, data.pet.speciesId, expect.any(Date));
    expect(mockPersistPetState).toHaveBeenCalledTimes(1);
  });

  it("rejects egg stage and paused pets with 400", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet({ stage: "egg", speciesId: "egg" }));
    const eggRes = await POST(makeRequest({ mode: "ready_graduate" }));
    expect(eggRes.status).toBe(400);
    expect((await eggRes.json()).error).toBe("QA: El huevo todavía no ha nacido.");

    mockGetSimulatedActivePet.mockResolvedValue(makePet({ status: "paused" }));
    const pausedRes = await POST(makeRequest({ mode: "ready_graduate" }));
    expect(pausedRes.status).toBe(400);
    expect((await pausedRes.json()).error).toBe("QA: Saca a la mascota de la guardería para prepararla.");
    expect(mockPersistPetState).not.toHaveBeenCalled();
  });
});

describe("POST /api/dev/simulate (trip_back)", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.clearAllMocks();
    mockGetCurrentUser.mockResolvedValue(fakeUser);
    mockGetProgress.mockResolvedValue({ residents: [] });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("finishes open expeditions even when there is no active pet", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(null);
    mockSelectReturning([{ id: "trip-1" }]);
    const { set } = mockUpdateChain();

    const before = Date.now();
    const res = await POST(makeRequest({ mode: "trip_back" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.pet).toBeUndefined();
    expect(data.progress).toEqual({ residents: [] });
    expect(data.message).toBe("QA: ¡Expediciones finalizadas! Recíbelas en el Santuario.");
    const [{ returnsAt }] = set.mock.calls[0] as [{ returnsAt: Date }];
    expect(returnsAt.getTime()).toBeLessThan(before);
  });

  it("returns active pet DTO when finishing expeditions with an active pet", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet());
    mockSelectReturning([{ id: "trip-1" }]);
    mockUpdateChain();

    const res = await POST(makeRequest({ mode: "trip_back" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.pet.id).toBe("pet-1");
  });

  it("returns 400 when there are no open expeditions", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(null);
    mockSelectReturning([]);

    const res = await POST(makeRequest({ mode: "trip_back" }));
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toBe("QA: No hay expediciones en curso. Envía una graduada desde el Santuario.");
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe("POST /api/dev/simulate (write_diary)", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.clearAllMocks();
    mockGetCurrentUser.mockResolvedValue(fakeUser);
    mockPersistPetState.mockResolvedValue(undefined);
    mockWriteDiary.mockResolvedValue(undefined);
    mockGetProgress.mockResolvedValue({ diary: { petId: "pet-1", day: "2026-12-30" } });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not insert a fallback entry if writeDiary already wrote one", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet());
    mockDeleteChain();
    mockUpdateChain();
    mockSelectReturning([{ day: "2026-12-30" }]);

    const res = await POST(makeRequest({ mode: "write_diary" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.message).toBe("QA: ¡Página del diario escrita!");
    expect(mockWriteDiary).toHaveBeenCalledTimes(1);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("inserts a quiet-day fallback entry when writeDiary wrote nothing", async () => {
    const pet = makePet({ stage: "child", speciesId: "pollito" });
    mockGetSimulatedActivePet.mockResolvedValue(pet);
    mockDeleteChain();
    mockUpdateChain();
    mockSelectReturning([]);
    const { values } = mockInsertIgnoreChain();

    const res = await POST(makeRequest({ mode: "write_diary" }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.message).toBe("QA: ¡Página del diario escrita!");
    expect(values).toHaveBeenCalledTimes(1);
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        petId: pet.id,
        userId: fakeUser.id,
        stage: "child",
        speciesId: "pollito",
        text: expect.any(String),
      })
    );
    const [inserted] = values.mock.calls[0] as [{ text: string }];
    expect(inserted.text.length).toBeGreaterThan(0);
  });

  it("rejects egg stage with 400", async () => {
    mockGetSimulatedActivePet.mockResolvedValue(makePet({ stage: "egg", speciesId: "egg" }));

    const res = await POST(makeRequest({ mode: "write_diary" }));
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toBe("QA: El huevo todavía no escribe en el diario.");
    expect(mockWriteDiary).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
