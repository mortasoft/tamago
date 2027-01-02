import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { petStateToDTO } from "@/lib/game/mapper";
import { getSimulatedActivePet } from "@/lib/pet-service";
import { GameError, getProgress } from "@/lib/progress-service";
import { collectTreasure, fulfillWishIfMatches, resolvePetIsland } from "@/lib/retention-service";
import { isIsland } from "@/lib/world/island-list";

const schema = z.object({
  island: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const now = new Date();
  const pet = await getSimulatedActivePet(user, now);
  if (!pet || pet.status !== "alive" || pet.stage === "egg") {
    return NextResponse.json({ error: "Tu mascota debe estar despierta en la isla." }, { status: 400 });
  }

  const island = isIsland(parsed.data.island) ? parsed.data.island : resolvePetIsland(pet);

  try {
    const drop = await collectTreasure(user, island, "forage", now);
    if (!drop) {
      return NextResponse.json({ ok: false, error: "No encontraste nada esta vez." }, { status: 400 });
    }
    const { pet: afterWish, wishMessage } = await fulfillWishIfMatches(user, pet, { kind: "treasure" }, now);
    const parts = [drop.message, drop.milestoneMessage, wishMessage].filter(Boolean);
    return NextResponse.json({
      ok: true,
      treasure: drop.treasure,
      isNew: drop.isNew,
      coinsAwarded: drop.coinsAwarded,
      message: parts.join(" "),
      pet: afterWish ? petStateToDTO(afterWish, now) : petStateToDTO(pet, now),
      progress: await getProgress(user, now),
    });
  } catch (error) {
    if (error instanceof GameError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }
    throw error;
  }
}
