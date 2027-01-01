import { and, desc, eq, isNull, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { diaryEntries, diaryFacts, pets, type UserRow } from "@/db/schema";
import { dayKey } from "./game/calendar";
import { previousDay, writeEntry, type Fact, type FactKind } from "./game/diary";
import type { DiaryEntryDTO, PetState, Stage } from "./game/types";
import { palette, traitOf } from "./progress-service";

/** Lo que pasó, sin contar cuántas veces: [clase, detalle]. */
export type Memory = [kind: FactKind, detail?: string];

/** Apunta lo que acaba de vivir la mascota para contarlo esta noche. */
export async function remember(user: Pick<UserRow, "id" | "timezone">, pet: PetState, memories: Memory[], now = new Date()) {
  if (!memories.length || pet.stage === "egg") return;
  const { stage, speciesId } = pet;
  await getDb()
    .insert(diaryFacts)
    .values(
      memories.map(([kind, detail = ""]) => ({
        petId: pet.id,
        day: dayKey(now, user.timezone),
        kind,
        detail: detail.slice(0, 60),
        userId: user.id,
        stage,
        speciesId,
        at: now,
      }))
    )
    .onDuplicateKeyUpdate({ set: { count: sql`${diaryFacts.count} + 1`, stage, speciesId, at: now } });
}

/** Escribe las páginas de los días ya terminados. Repetirlo no cambia nada. */
export async function writeDiary(user: Pick<UserRow, "id" | "timezone">, pet: PetState | null, now = new Date()) {
  const db = getDb();
  const today = dayKey(now, user.timezone);
  const rows = await db
    .select({ fact: diaryFacts, id: pets.id, trait: pets.trait })
    .from(diaryFacts)
    .innerJoin(pets, eq(pets.id, diaryFacts.petId))
    .where(and(eq(diaryFacts.userId, user.id), lt(diaryFacts.day, today)));

  const pages = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = `${row.fact.petId}:${row.fact.day}`;
    pages.set(key, [...(pages.get(key) ?? []), row]);
  }
  for (const page of pages.values()) {
    const { petId, day } = page[0].fact;
    // Cuenta el día con la edad que tenía al acostarse.
    const last = page.reduce((a, b) => (b.fact.at > a.fact.at ? b : a)).fact;
    const facts: Fact[] = page.map(({ fact }) => ({ kind: fact.kind as FactKind, detail: fact.detail, count: fact.count }));
    const text = writeEntry({ petId, stage: last.stage as Stage, trait: traitOf(page[0]) }, day, facts);
    await db.transaction(async (tx) => {
      await tx.insert(diaryEntries).ignore().values({ petId, day, userId: user.id, stage: last.stage, speciesId: last.speciesId, text });
      await tx.delete(diaryFacts).where(and(eq(diaryFacts.petId, petId), eq(diaryFacts.day, day)));
    });
  }

  // Un día sin novedades también se escribe, pero solo si ya llevaba un diario:
  // en las mascotas anteriores al diario no sabemos si de verdad no pasó nada.
  const yesterday = previousDay(today);
  if (!pet || pet.status !== "alive" || pet.stage === "egg" || pages.has(`${pet.id}:${yesterday}`)) return;
  const [latest] = await db
    .select({ day: diaryEntries.day })
    .from(diaryEntries)
    .where(eq(diaryEntries.petId, pet.id))
    .orderBy(desc(diaryEntries.day))
    .limit(1);
  if (!latest || latest.day >= yesterday) return;
  await db
    .insert(diaryEntries)
    .ignore()
    .values({ petId: pet.id, day: yesterday, userId: user.id, stage: pet.stage, speciesId: pet.speciesId, text: writeEntry({ petId: pet.id, stage: pet.stage, trait: pet.trait }, yesterday, []) });
}

export async function getDiary(userId: string): Promise<DiaryEntryDTO[]> {
  const rows = await getDb()
    .select({ entry: diaryEntries, petName: pets.name, palette: pets.palette })
    .from(diaryEntries)
    .innerJoin(pets, eq(pets.id, diaryEntries.petId))
    .where(eq(diaryEntries.userId, userId))
    .orderBy(desc(diaryEntries.day), desc(pets.bornAt))
    .limit(120);
  return rows.map(({ entry, petName, palette: color }) => ({
    petId: entry.petId,
    petName,
    day: entry.day,
    stage: entry.stage as Stage,
    speciesId: entry.speciesId,
    palette: palette(color),
    text: entry.text,
    unread: entry.readAt === null,
  }));
}

export async function markDiaryRead(userId: string, now = new Date()) {
  await getDb().update(diaryEntries).set({ readAt: now }).where(and(eq(diaryEntries.userId, userId), isNull(diaryEntries.readAt)));
}
