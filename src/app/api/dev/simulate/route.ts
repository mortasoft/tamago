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
import { getSimulatedActivePet, persistPetState } from "@/lib/pet-service";

const devSimSchema = z.object({
  mode: z.enum(["advance_hours", "add_xp", "add_poop", "make_sick", "force_evo", "kill"]),
  hours: z.number().min(0.1).max(168).optional(),
  xp: z.number().int().min(10).max(5000).optional(),
});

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
  if (!pet) {
    return NextResponse.json({ error: "No hay mascota activa." }, { status: 404 });
  }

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
      const next = computeNextEvolution(pet, Math.max(30, getActiveStageHours(pet, now)));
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
    message: `Simulación dev ejecutada: ${parsed.data.mode}`,
  });
}
