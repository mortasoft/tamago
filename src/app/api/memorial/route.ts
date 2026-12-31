import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { pets } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getSpecies } from "@/lib/game/species";
import type { MemorialEntryDTO } from "@/lib/game/types";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(pets)
    .where(and(eq(pets.userId, user.id), eq(pets.status, "dead")))
    .orderBy(desc(pets.diedAt))
    .limit(50);

  const entries: MemorialEntryDTO[] = rows
    .filter((row) => row.diedAt)
    .map((row) => {
      const diedAt = row.diedAt!;
      const activeMs = Math.max(
        0,
        diedAt.getTime() - row.bornAt.getTime() - row.totalPausedSeconds * 1000
      );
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
      };
    });

  return NextResponse.json({ entries });
}
