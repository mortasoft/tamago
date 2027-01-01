import { and, eq, isNull, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { petStateToDTO, rowToUserSettings } from "@/lib/game/mapper";
import {
  addXp,
  computeNextEvolution,
  getActiveStageHours,
  simulatePet,
} from "@/lib/game/simulation";
import { GRADUATION } from "@/lib/game/lifecycle";
import { getProgress } from "@/lib/progress-service";
import { getDb } from "@/db";
import { diaryEntries, diaryFacts, expeditions, users } from "@/db/schema";
import { writeDiary } from "@/lib/diary-service";
import { dayKey } from "@/lib/game/calendar";
import { previousDay } from "@/lib/game/diary";
import { SPECIES_BY_ID } from "@/lib/game/species";
import {
  createNewEgg,
  getSimulatedActivePet,
  persistPetState,
  unlockBestiarySpecies,
} from "@/lib/pet-service";

const devSimSchema = z.object({
  mode: z.enum([
    "advance_hours",
    "add_xp",
    "add_poop",
    "make_sick",
    "force_evo",
    "kill",
    "set_species",
    "add_coins",
    "nest_egg",
    "ready_graduate",
    "trip_back",
    "write_diary",
  ]),
  hours: z.number().min(0.1).max(168).optional(),
  xp: z.number().int().min(10).max(5000).optional(),
  speciesId: z.string().min(1).max(40).optional(),
});

const MIN_LEVEL_BY_STAGE = {
  egg: 1,
  baby: 1,
  child: 3,
  teen: 6,
  adult: 10,
} as const;

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Solo disponible en desarrollo." },
      { status: 403 }
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = devSimSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parámetros inválidos." }, { status: 400 });
  }

  const now = new Date();
  let pet = await getSimulatedActivePet(user, now);

  if (parsed.data.mode === "set_species") {
    const speciesId = parsed.data.speciesId;
    const target = speciesId ? SPECIES_BY_ID[speciesId] : undefined;
    if (!target) {
      return NextResponse.json({ error: "Especie no válida." }, { status: 400 });
    }

    if (!pet) {
      pet = await createNewEgg(user.id, "QA Pet");
    }

    pet.speciesId = target.id;
    pet.stage = target.stage;
    pet.status = "alive";
    pet.diedAt = null;
    pet.deathCause = null;
    pet.pendingEvolutionSpeciesId = null;
    pet.stageUpdatedAt = now;
    pet.stageActiveMinutes = 0;
    pet.lastSimulatedAt = now;

    if (target.stage === "egg") {
      pet.eggProgress = 50;
      pet.hatchedAt = null;
      pet.level = 1;
      pet.xp = 0;
    } else {
      pet.eggProgress = 100;
      pet.hatchedAt = pet.hatchedAt ?? now;
      pet.level = Math.max(pet.level, MIN_LEVEL_BY_STAGE[target.stage]);
      await unlockBestiarySpecies(user.id, target.id, now);
    }

    await persistPetState(pet);
    return NextResponse.json({
      ok: true,
      pet: petStateToDTO(pet, now),
      message: `QA: Mascota cambiada a ${target.name} (${target.stage})`,
    });
  }

  if (!pet) {
    return NextResponse.json({ error: "No hay mascota activa." }, { status: 404 });
  }

  let message = `Simulación dev ejecutada: ${parsed.data.mode}`;
  switch (parsed.data.mode) {
    case "advance_hours": {
      const hours = parsed.data.hours ?? 6;
      const past = new Date(pet.lastSimulatedAt.getTime() - hours * 3_600_000);
      pet = {
        ...pet,
        lastSimulatedAt: past,
        stageUpdatedAt: new Date(pet.stageUpdatedAt.getTime() - hours * 3_600_000),
        lastPoopAt: new Date(pet.lastPoopAt.getTime() - hours * 3_600_000),
      };
      pet = simulatePet(pet, rowToUserSettings(user), now);
      break;
    }
    case "add_xp": {
      pet = addXp(pet, parsed.data.xp ?? 200);
      const next = computeNextEvolution(pet, Math.max(30, getActiveStageHours(pet)));
      if (next) pet.pendingEvolutionSpeciesId = next;
      break;
    }
    case "add_poop": {
      pet.poopCount = Math.min(4, pet.poopCount + 1);
      pet.hygiene = Math.max(0, pet.hygiene - 25);
      break;
    }
    case "make_sick": {
      pet.isSick = true;
      pet.sickSince = now;
      pet.health = Math.max(15, pet.health - 30);
      break;
    }
    case "force_evo": {
      if (pet.stage !== "egg" && pet.stage !== "adult") {
        pet.level = Math.max(pet.level, pet.stage === "baby" ? 3 : pet.stage === "child" ? 6 : 10);
        const next = computeNextEvolution(pet, 48);
        if (next) pet.pendingEvolutionSpeciesId = next;
      }
      break;
    }
    case "add_coins": {
      await getDb().update(users).set({ coins: sql`${users.coins} + 200` }).where(eq(users.id, user.id));
      break;
    }
    case "nest_egg": {
      if (pet.stage === "egg") {
        return NextResponse.json(
          { error: "QA: El huevo todavía no ha nacido." },
          { status: 400 }
        );
      }
      if (pet.status === "paused") {
        return NextResponse.json(
          { error: "QA: Saca a la mascota de la guardería para poner un huevo." },
          { status: 400 }
        );
      }
      if (pet.nestEgg) {
        return NextResponse.json(
          { error: "QA: Ya hay un huevo en el nido." },
          { status: 400 }
        );
      }
      if (pet.eggsLaid >= 127) {
        return NextResponse.json(
          { error: "QA: Límite técnico de huevos alcanzado." },
          { status: 400 }
        );
      }
      pet.nestEgg = true;
      pet.eggsLaid += 1;
      pet.lastEggMinutes = pet.stageActiveMinutes;
      message = "QA: ¡Huevo puesto en el nido!";
      break;
    }
    case "ready_graduate": {
      pet.stageActiveMinutes = Math.max(pet.stageActiveMinutes, GRADUATION.minutes);
      pet.bond = 100;
      pet.isSick = false;
      pet.careScoreSum = 90;
      pet.careScoreTicks = 1;
      break;
    }
    case "trip_back": {
      await getDb().update(expeditions).set({ returnsAt: now }).where(and(eq(expeditions.userId, user.id), isNull(expeditions.claimedAt)));
      break;
    }
    case "write_diary": {
      // Lo vivido hoy pasa a ser de ayer, y se escribe ya.
      const today = dayKey(now, user.timezone);
      const yesterday = previousDay(today);
      await getDb().delete(diaryEntries).where(and(eq(diaryEntries.petId, pet.id), eq(diaryEntries.day, yesterday)));
      await getDb().delete(diaryFacts).where(and(eq(diaryFacts.petId, pet.id), eq(diaryFacts.day, yesterday)));
      await getDb().update(diaryFacts).set({ day: yesterday }).where(and(eq(diaryFacts.petId, pet.id), eq(diaryFacts.day, today)));
      await writeDiary(user, pet, now);
      break;
    }
    case "kill": {
      pet.status = "dead";
      pet.health = 0;
      pet.diedAt = now;
      pet.deathCause = "Prueba de memorial (modo desarrollo)";
      break;
    }
  }

  await persistPetState(pet);
  return NextResponse.json({
    ok: true,
    pet: petStateToDTO(pet, now),
    progress: await getProgress(user, now),
    message,
  });
}
