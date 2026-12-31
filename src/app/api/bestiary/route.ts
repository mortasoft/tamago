import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { bestiaryUnlocks } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { SPECIES_CATALOG } from "@/lib/game/species";
import type { BestiaryEntryDTO } from "@/lib/game/types";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const db = getDb();
  const unlocks = await db
    .select()
    .from(bestiaryUnlocks)
    .where(eq(bestiaryUnlocks.userId, user.id));

  const unlockMap = new Map(unlocks.map((u) => [u.speciesId, u]));

  const entries: BestiaryEntryDTO[] = SPECIES_CATALOG.map((species) => {
    const unlock = unlockMap.get(species.id);
    return {
      ...species,
      unlocked: Boolean(unlock),
      unlockedAt: unlock ? unlock.unlockedAt.toISOString() : null,
      timesObtained: unlock?.timesObtained ?? 0,
    };
  });

  return NextResponse.json({
    entries,
    unlockedCount: unlocks.length,
    totalCount: SPECIES_CATALOG.length,
  });
}
