import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { petStateToDTO, rowToUserSettings } from "@/lib/game/mapper";
import {
  applyCleanPoop,
  applyConfirmEvolution,
  applyFeed,
  applyHatchEgg,
  applyHeal,
  applyToggleLights,
  applyTogglePause,
  applyWarmEgg,
} from "@/lib/game/simulation";
import { getSpecies } from "@/lib/game/species";
import {
  getSimulatedActivePet,
  persistPetState,
  unlockBestiarySpecies,
} from "@/lib/pet-service";

const actionSchema = z.object({
  action: z.enum([
    "warm_egg",
    "hatch",
    "feed_meal",
    "feed_snack",
    "clean",
    "heal",
    "toggle_lights",
    "toggle_pause",
    "evolve",
  ]),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Acción inválida." }, { status: 400 });
  }

  const now = new Date();
  const pet = await getSimulatedActivePet(user, now);
  if (!pet) {
    return NextResponse.json(
      { error: "No tienes una mascota activa." },
      { status: 404 }
    );
  }

  if (pet.status === "dead") {
    return NextResponse.json({
      pet: petStateToDTO(pet, now),
      ok: false,
      message: `${pet.name} pasó a mejor vida.`,
    });
  }

  const settings = rowToUserSettings(user);
  let result;
  switch (parsed.data.action) {
    case "warm_egg":
      result = applyWarmEgg(pet, now);
      break;
    case "hatch":
      result = applyHatchEgg(pet, now);
      break;
    case "feed_meal":
      result = applyFeed(pet, "meal", now);
      break;
    case "feed_snack":
      result = applyFeed(pet, "snack", now);
      break;
    case "clean":
      result = applyCleanPoop(pet, now);
      break;
    case "heal":
      result = applyHeal(pet, now);
      break;
    case "toggle_lights":
      result = applyToggleLights(pet, settings, now);
      break;
    case "toggle_pause":
      result = applyTogglePause(pet, now);
      break;
    case "evolve":
      result = applyConfirmEvolution(pet, now);
      break;
  }

  if (result.ok) {
    await persistPetState(result.pet);
  }

  let unlockedSpecies = null;
  if (result.unlockedSpeciesId) {
    const isNew = await unlockBestiarySpecies(
      user.id,
      result.unlockedSpeciesId,
      now
    );
    unlockedSpecies = {
      ...getSpecies(result.unlockedSpeciesId),
      isNew,
    };
  }

  return NextResponse.json({
    ok: result.ok,
    message: result.message,
    pet: petStateToDTO(result.pet, now),
    unlockedSpecies,
  });
}
