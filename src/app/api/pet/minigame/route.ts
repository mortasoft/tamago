import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { remember } from "@/lib/diary-service";
import { dayKey, getWeather } from "@/lib/game/calendar";
import { petStateToDTO } from "@/lib/game/mapper";
import { extremePrize } from "@/lib/game/pace";
import { applyMinigameResult } from "@/lib/game/simulation";
import type { Deed } from "@/lib/game/missions";
import { getSpecies } from "@/lib/game/species";
import type { IslandGameType } from "@/lib/game/types";
import { getWeatherBonus } from "@/lib/game/weather-effects";
import { HOME_ISLAND } from "@/lib/world/island-list";
import { ISLAND_GAME_GOALS } from "@/lib/world/games/goals";
import { getProgress, grantCoins, payForGame, track } from "@/lib/progress-service";
import { collectTreasure, fulfillWishIfMatches } from "@/lib/retention-service";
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
  const currentIsland = pet.island ?? HOME_ISLAND[getSpecies(pet.speciesId).lineage];
  const weather = getWeather(dayKey(now, user.timezone), currentIsland);
  const weatherBonus = getWeatherBonus(weather);
  const effectiveScore =
    game === "setas" && weatherBonus.setasScoreBonus > 0
      ? Math.min(50, score + weatherBonus.setasScoreBonus)
      : score;

  const goal = ISLAND_GAME_GOALS[game as IslandGameType] as number | undefined;
  // En los juegos de isla la victoria la decide el marcador, no el navegador.
  const won = goal === undefined ? parsed.data.won : effectiveScore >= goal;
  const prize = extremePrize(user.difficulty, pet.extremeMinutes);
  const result = applyMinigameResult(
    pet,
    game,
    won,
    effectiveScore,
    now,
    { xpMultiplier: weatherBonus.xpMultiplier * prize }
  );

  let coins = 0;
  let finalPet = result.pet;
  const extraNotes: string[] = [];
  if (result.ok) {
    await persistPetState(result.pet);
    const deeds: Deed[] = ["play"];
    if (won) deeds.push("win");
    if (won && prize > 1) deeds.push("win_extreme");
    if (goal !== undefined) {
      deeds.push("island_game");
      if (won) deeds.push(`win_${game}` as Deed);
    }
    await track(user, deeds, now);
    await remember(user, result.pet, [[won ? "win" : "lose"]], now);
    coins = await payForGame(user, won, effectiveScore, now);
    const extraCoins =
      Math.ceil(coins * (prize - 1)) +
      weatherBonus.extraMinigameCoins +
      (game === "setas" ? weatherBonus.setasExtraCoins : 0);
    if (extraCoins > 0) {
      await grantCoins(user.id, extraCoins);
      coins += extraCoins;
    }
    const { pet: afterWish, wishMessage } = await fulfillWishIfMatches(user, result.pet, { kind: "minigame" }, now);
    if (afterWish) finalPet = afterWish;
    if (wishMessage) extraNotes.push(wishMessage);
    if (goal !== undefined) {
      const drop = await collectTreasure(user, currentIsland, "minigame", now);
      if (drop) {
        extraNotes.push(drop.message);
        if (drop.milestoneMessage) extraNotes.push(drop.milestoneMessage);
      }
    }
  }

  const baseMsg = coins ? `${result.message} · +${coins} monedas${prize > 1 ? " (premio de Extremo)" : ""}` : result.message;
  return NextResponse.json({
    ok: result.ok,
    message: [baseMsg, ...extraNotes].filter(Boolean).join(" "),
    progress: await getProgress(user, now),
    pet: petStateToDTO(finalPet, now),
  });
}
