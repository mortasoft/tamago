import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { bestiaryUnlocks } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { dayKey, getWeather } from "@/lib/game/calendar";
import { petStateToDTO } from "@/lib/game/mapper";
import { RARE_PALETTES } from "@/lib/game/personality";
import { pick } from "@/lib/game/random";
import { SPECIES_CATALOG } from "@/lib/game/species";
import { effectiveRareChance, NEW_EGG_BASE_RARE_CHANCE } from "@/lib/game/weather-effects";
import { GameError, getProgress, incubateStoredEgg } from "@/lib/progress-service";
import {
  createNewEgg,
  getAway,
  getLatestMemorial,
  getSimulatedActivePet,
} from "@/lib/pet-service";

const createPetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio.")
    .max(40, "Máximo 40 caracteres."),
  eggLineage: z
    .enum([
      "random",
      "aves",
      "conejos",
      "roedores",
      "cachorros",
      "clasica",
      "dragones",
      "hadas",
      "pelea",
      "fantasma",
    ])
    .optional(),
  /** Huevo guardado en la mochila. */
  eggId: z.string().uuid().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const now = new Date();
  const pet = await getSimulatedActivePet(user, now);
  const db = getDb();
  const unlocks = await db
    .select({ speciesId: bestiaryUnlocks.speciesId })
    .from(bestiaryUnlocks)
    .where(eq(bestiaryUnlocks.userId, user.id));

  const latestMemorial = !pet ? await getLatestMemorial(user.id) : null;

  return NextResponse.json({
    pet: pet ? petStateToDTO(pet, now) : null,
    away: await getAway(user, pet, now),
    latestMemorial,
    bestiarySummary: {
      unlockedCount: unlocks.length,
      totalCount: SPECIES_CATALOG.length,
    },
    serverTime: now.toISOString(),
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const existing = await getSimulatedActivePet(user);
  if (existing && existing.status !== "dead") {
    return NextResponse.json(
      { error: "Ya tienes una mascota activa." },
      { status: 409 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createPetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Nombre inválido." },
      { status: 400 }
    );
  }

  let pet;
  try {
    if (parsed.data.eggId) {
      pet = await incubateStoredEgg(user, parsed.data.eggId, parsed.data.name);
    } else {
      const weather = getWeather(dayKey(new Date(), user.timezone), "pradera");
      const rare = Math.random() < effectiveRareChance(NEW_EGG_BASE_RARE_CHANCE, weather);
      const paletteOverride = rare ? pick(RARE_PALETTES, Math.random()) : undefined;
      pet = await createNewEgg(
        user.id,
        parsed.data.name,
        parsed.data.eggLineage ?? "random",
        undefined,
        paletteOverride
      );
    }
  } catch (error) {
    if (!(error instanceof GameError)) throw error;
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
  return NextResponse.json(
    { pet: petStateToDTO(pet), progress: await getProgress(user), message: `¡Un nuevo huevo llamado ${pet.name} está listo!` },
    { status: 201 }
  );
}
