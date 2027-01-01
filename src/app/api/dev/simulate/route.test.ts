import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PetState } from "@/lib/game/types";

const mockGetCurrentUser = vi.fn();
const mockGetSimulatedActivePet = vi.fn();
const mockPersistPetState = vi.fn();
const mockGetProgress = vi.fn();

vi.mock("@/lib/auth", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/lib/pet-service", () => ({
  createNewEgg: vi.fn(),
  getSimulatedActivePet: (...args: unknown[]) => mockGetSimulatedActivePet(...args),
  persistPetState: (...args: unknown[]) => mockPersistPetState(...args),
  unlockBestiarySpecies: vi.fn(),
}));

vi.mock("@/lib/progress-service", () => ({
  getProgress: (...args: unknown[]) => mockGetProgress(...args),
}));

vi.mock("@/db", () => ({
  getDb: vi.fn(),
}));

vi.mock("@/lib/diary-service", () => ({
  writeDiary: vi.fn(),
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
