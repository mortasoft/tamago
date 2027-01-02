import crypto from "node:crypto";
import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  bestiaryUnlocks,
  pets,
  type PetRow,
  type StoredEggRow,
  type UserRow,
} from "@/db/schema";
import { awaySummary, parseSeen, takeSeen, type AwayDTO } from "@/lib/game/away";
import { rowToPetState, rowToUserSettings } from "@/lib/game/mapper";
import { isPalette, isTrait, makePersonality } from "@/lib/game/personality";
import { simulatePet } from "@/lib/game/simulation";
import { getEggSpeciesIdForLineage, getSpecies } from "@/lib/game/species";
import type { EggLineageChoice, MemorialEntryDTO, PetState } from "@/lib/game/types";
import type { PaletteId } from "@/lib/game/personality";
import { isIsland } from "@/lib/world/island-list";

export async function persistPetState(
  pet: PetState,
  db: Pick<ReturnType<typeof getDb>, "update"> = getDb()
): Promise<void> {
  await db
    .update(pets)
    .set({
      speciesId: pet.speciesId,
      stage: pet.stage,
      status: pet.status,
      hunger: pet.hunger,
      happiness: pet.happiness,
      hygiene: pet.hygiene,
      energy: pet.energy,
      health: pet.health,
      poopCount: pet.poopCount,
      isSick: pet.isSick,
      sickSince: pet.sickSince,
      isSleeping: pet.isSleeping,
      lightsOff: pet.lightsOff,
      starvingSince: pet.starvingSince,
      level: pet.level,
      xp: pet.xp,
      eggProgress: pet.eggProgress,
      pendingEvolutionSpeciesId: pet.pendingEvolutionSpeciesId,
      careMistakes: pet.careMistakes,
      mealsFed: pet.mealsFed,
      snacksFed: pet.snacksFed,
      snackStreak: pet.snackStreak,
      overfeedCount: pet.overfeedCount,
      gamesPlayed: pet.gamesPlayed,
      gamesWon: pet.gamesWon,
      poopsCleaned: pet.poopsCleaned,
      medicinesGiven: pet.medicinesGiven,
      careScoreSum: pet.careScoreSum,
      careScoreTicks: pet.careScoreTicks,
      hatchedAt: pet.hatchedAt,
      stageUpdatedAt: pet.stageUpdatedAt,
      lastSimulatedAt: pet.lastSimulatedAt,
      lastPoopAt: pet.lastPoopAt,
      pausedAt: pet.pausedAt,
      totalPausedSeconds: pet.totalPausedSeconds,
      diedAt: pet.diedAt,
      deathCause: pet.deathCause,
      stageActiveMinutes: pet.stageActiveMinutes,
      extremeMinutes: pet.extremeMinutes,
      bond: pet.bond,
      bondToday: pet.bondToday,
      bondDay: pet.bondDay,
      trait: pet.trait,
      favoriteFood: pet.favoriteFood,
      dislikedFood: pet.dislikedFood,
      favoriteIsland: pet.favoriteIsland,
      discoveries: pet.discoveries.join(","),
      palette: pet.palette,
      island: pet.island,
      lastTravelAt: pet.lastTravelAt ?? null,
      travelStreak: pet.travelStreak ?? 0,
      hat: pet.hat,
      eggsLaid: pet.eggsLaid,
      lastEggMinutes: pet.lastEggMinutes,
      // Un guardado atrasado no puede devolver al nido un huevo ya recogido.
      nestEgg: sql`IF(${pets.eggsLaid} < ${pet.eggsLaid}, 1, ${pet.nestEgg ? pets.nestEgg : 0})`,
      graduatedAt: pet.graduatedAt,
    })
    // Una revisión en segundo plano no puede deshacer una graduación.
    .where(and(eq(pets.id, pet.id), ne(pets.status, "graduated")));
}

export async function getSimulatedActivePet(
  user: UserRow,
  now = new Date()
): Promise<PetState | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(pets)
    .where(
      and(eq(pets.userId, user.id), inArray(pets.status, ["alive", "paused"]))
    )
    .orderBy(desc(pets.bornAt))
    .limit(1);

  if (!rows[0]) return null;

  const original = rowToPetState(rows[0]);
  const simulated = simulatePet(original, rowToUserSettings(user), now);

  if (simulated.lastSimulatedAt.getTime() !== original.lastSimulatedAt.getTime()) {
    await persistPetState(simulated);
  }

  return simulated;
}

async function readSeen(petId: string) {
  const [row] = await getDb().select({ seen: pets.seen }).from(pets).where(eq(pets.id, petId)).limit(1);
  return parseSeen(row?.seen);
}

/** Lo que ha pasado desde la última vez que el jugador la vio. */
export async function getAway(user: UserRow, pet: PetState | null, now: Date): Promise<AwayDTO | null> {
  if (!pet || pet.status !== "alive") return null;
  return awaySummary(await readSeen(pet.id), pet, rowToUserSettings(user), now);
}

/** Apunta que la está viendo. Si hay una ausencia sin leer no la pisa, salvo que ya la haya leído. */
export async function markSeen(user: UserRow, pet: PetState, read: boolean, now: Date): Promise<boolean> {
  if (!read && (await getAway(user, pet, now))) return false;
  await getDb().update(pets).set({ seen: JSON.stringify(takeSeen(pet, now)) }).where(eq(pets.id, pet.id));
  return true;
}

export async function createNewEgg(
  userId: string,
  name: string,
  egg: EggLineageChoice | StoredEggRow = "random",
  db: Pick<ReturnType<typeof getDb>, "insert" | "select"> = getDb(),
  paletteOverride?: PaletteId
): Promise<PetState> {
  const now = new Date();
  const id = crypto.randomUUID();
  const trimmedName = name.trim().slice(0, 40) || "Tamago";
  const stored = typeof egg === "string" ? null : egg;
  const speciesId = typeof egg === "string" ? getEggSpeciesIdForLineage(egg) : egg.speciesId;
  const character = makePersonality(id, {
    trait: isTrait(stored?.trait) ? stored.trait : undefined,
    favoriteFood: stored?.favoriteFood ?? undefined,
    favoriteIsland: isIsland(stored?.favoriteIsland) ? stored.favoriteIsland : undefined,
  });

  await db.insert(pets).values({
    id,
    userId,
    name: trimmedName,
    speciesId,
    stage: "egg",
    status: "alive",
    hunger: 85,
    happiness: 85,
    hygiene: 100,
    energy: 100,
    health: 100,
    poopCount: 0,
    isSick: false,
    isSleeping: false,
    lightsOff: false,
    level: 1,
    xp: 0,
    eggProgress: 0,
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
    bornAt: now,
    stageUpdatedAt: now,
    lastSimulatedAt: now,
    lastPoopAt: now,
    totalPausedSeconds: 0,
    ...character,
    palette: paletteOverride ?? stored?.palette ?? "normal",
    generation: stored?.generation ?? 1,
    parentName: stored?.parentName ?? null,
  });

  const [created] = await db
    .select()
    .from(pets)
    .where(eq(pets.id, id))
    .limit(1);
  return rowToPetState(created);
}

export async function unlockBestiarySpecies(
  userId: string,
  speciesId: string,
  now = new Date()
): Promise<boolean> {
  const db = getDb();
  const existing = await db
    .select()
    .from(bestiaryUnlocks)
    .where(
      and(
        eq(bestiaryUnlocks.userId, userId),
        eq(bestiaryUnlocks.speciesId, speciesId)
      )
    )
    .limit(1);

  if (existing[0]) {
    await db
      .update(bestiaryUnlocks)
      .set({
        timesObtained: sql`${bestiaryUnlocks.timesObtained} + 1`,
      })
      .where(
        and(
          eq(bestiaryUnlocks.userId, userId),
          eq(bestiaryUnlocks.speciesId, speciesId)
        )
      );
    return false;
  }

  await db.insert(bestiaryUnlocks).values({
    userId,
    speciesId,
    unlockedAt: now,
    timesObtained: 1,
  });
  return true;
}

export async function getLatestMemorial(
  userId: string
): Promise<MemorialEntryDTO | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(pets)
    .where(and(eq(pets.userId, userId), eq(pets.status, "dead")))
    .orderBy(desc(pets.diedAt))
    .limit(1);

  const row = rows[0];
  if (!row || !row.diedAt) return null;
  // Si la última mascota se graduó, no hay despedida pendiente.
  const [graduate] = await db
    .select({ at: pets.graduatedAt })
    .from(pets)
    .where(and(eq(pets.userId, userId), eq(pets.status, "graduated")))
    .orderBy(desc(pets.graduatedAt))
    .limit(1);
  if (graduate?.at && graduate.at > row.diedAt) return null;

  return rowToMemorial(row, row.diedAt);
}

export function rowToMemorial(row: PetRow, diedAt: Date): MemorialEntryDTO {
  const activeMs = Math.max(0, diedAt.getTime() - row.bornAt.getTime() - row.totalPausedSeconds * 1000);
  return {
    id: row.id,
    name: row.name,
    speciesId: row.speciesId,
    speciesName: getSpecies(row.speciesId).name,
    stage: row.stage as MemorialEntryDTO["stage"],
    level: row.level,
    daysLived: Math.max(0, Math.floor(activeMs / 86_400_000)),
    bornAt: row.bornAt.toISOString(),
    diedAt: diedAt.toISOString(),
    deathCause: row.deathCause ?? "Descuido prolongado",
    careMistakes: row.careMistakes,
    gamesWon: row.gamesWon,
    palette: isPalette(row.palette) ? row.palette : "normal",
    hat: row.hat,
    island: isIsland(row.island) ? row.island : null,
  };
}
