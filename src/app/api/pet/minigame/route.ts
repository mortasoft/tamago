import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { remember } from "@/lib/diary-service";
import { petStateToDTO } from "@/lib/game/mapper";
import { applyMinigameResult } from "@/lib/game/simulation";
import type { Deed } from "@/lib/game/missions";
import type { IslandGameType } from "@/lib/game/types";
import { ISLAND_GAME_GOALS } from "@/lib/world/games/goals";
import { getProgress, payForGame, track } from "@/lib/progress-service";
import { getSimulatedActivePet, persistPetState } from "@/lib/pet-service";

const minigameSchema = z.object({
  game: z.enum(["direction", "catch", "rps", "fruta", "pesca", "setas", "trineo", "luna"]),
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

  const { game, score } = parsed.data;
  const goal = ISLAND_GAME_GOALS[game as IslandGameType] as number | undefined;
  // En los juegos de isla la victoria la decide el marcador, no el navegador.
  const won = goal === undefined ? parsed.data.won : score >= goal;
  const result = applyMinigameResult(
    pet,
    game,
    won,
    parsed.data.score,
    now
  );

  let coins = 0;
  if (result.ok) {
    await persistPetState(result.pet);
    const deeds: Deed[] = ["play"];
    if (won) deeds.push("win");
    if (goal !== undefined) {
      deeds.push("island_game");
      if (won) deeds.push(`win_${game}` as Deed);
    }
    await track(user, deeds, now);
    await remember(user, result.pet, [[won ? "win" : "lose"]], now);
    coins = await payForGame(user, won, score, now);
  }

  return NextResponse.json({
    ok: result.ok,
    message: coins ? `${result.message} · +${coins} monedas` : result.message,
    progress: await getProgress(user, now),
    pet: petStateToDTO(result.pet, now),
  });
}
