import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { petStateToDTO } from "@/lib/game/mapper";
import { applyMinigameResult } from "@/lib/game/simulation";
import { getSimulatedActivePet, persistPetState } from "@/lib/pet-service";

const minigameSchema = z.object({
  game: z.enum(["direction", "catch", "rps"]),
  won: z.boolean(),
  score: z.number().int().min(0).max(50),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = minigameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Resultado de minijuego inválido." },
      { status: 400 }
    );
  }

  const now = new Date();
  const pet = await getSimulatedActivePet(user, now);
  if (!pet) {
    return NextResponse.json(
      { error: "No tienes una mascota activa." },
      { status: 404 }
    );
  }

  const result = applyMinigameResult(
    pet,
    parsed.data.game,
    parsed.data.won,
    parsed.data.score,
    now
  );

  if (result.ok) {
    await persistPetState(result.pet);
  }

  return NextResponse.json({
    ok: result.ok,
    message: result.message,
    pet: petStateToDTO(result.pet, now),
  });
}
