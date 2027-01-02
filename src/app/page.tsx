import { eq } from "drizzle-orm";
import { LoginScreen } from "@/components/LoginScreen";
import { TamagoApp } from "@/components/TamagoApp";
import { getDb } from "@/db";
import { bestiaryUnlocks } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { writeDiary } from "@/lib/diary-service";
import { petStateToDTO, rowToUserPublic } from "@/lib/game/mapper";
import { SPECIES_CATALOG } from "@/lib/game/species";
import { getProgress } from "@/lib/progress-service";
import { getAway, getLatestMemorial, getSimulatedActivePet } from "@/lib/pet-service";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const isDev = process.env.NODE_ENV === "development";
  const params = await searchParams;
  const user = await getCurrentUser();

  if (!user) {
    return <LoginScreen isDev={isDev} errorCode={params.error ?? null} />;
  }

  const now = new Date();
  const pet = await getSimulatedActivePet(user, now);
  await writeDiary(user, pet, now);
  const db = getDb();
  const unlocks = await db
    .select({ speciesId: bestiaryUnlocks.speciesId })
    .from(bestiaryUnlocks)
    .where(eq(bestiaryUnlocks.userId, user.id));
  const latestMemorial = !pet ? await getLatestMemorial(user.id) : null;

  return (
    <TamagoApp
      initialUser={rowToUserPublic(user)}
      initialPet={pet ? petStateToDTO(pet, now) : null}
      initialAway={await getAway(user, pet, now)}
      initialProgress={await getProgress(user, now)}
      initialLatestMemorial={latestMemorial}
      initialBestiarySummary={{
        unlockedCount: unlocks.length,
        totalCount: SPECIES_CATALOG.length,
      }}
      isDev={isDev}
    />
  );
}
