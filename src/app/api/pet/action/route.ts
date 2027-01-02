import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { remember, type Memory } from "@/lib/diary-service";
import { dayKey, getWeather } from "@/lib/game/calendar";
import { petStateToDTO, rowToUserSettings } from "@/lib/game/mapper";
import {
  applyCleanPoop,
  applyConfirmEvolution,
  applyFeed,
  applyGraduate,
  applyHatchEgg,
  applyHeal,
  applyItem,
  applyPetting,
  applyPlaydate,
  applySplashPuddle,
  applyToggleLights,
  applyTogglePause,
  applyTravel,
  applyTrick,
  applyWarmEgg,
} from "@/lib/game/simulation";
import { EXTREME_GRADUATE_MINUTES } from "@/lib/game/pace";
import { ITEMS_BY_ID } from "@/lib/game/items";
import type { Deed } from "@/lib/game/missions";
import { getSpecies } from "@/lib/game/species";
import { isTrick } from "@/lib/game/tricks";
import {
  getSimulatedActivePet,
  persistPetState,
  unlockBestiarySpecies,
} from "@/lib/pet-service";
import { isIsland } from "@/lib/world/island-list";
import {
  addMoment,
  collectNestEgg,
  GameError,
  getProgress,
  getTrickPoints,
  ownsHat,
  saveGraduation,
  savePlaydate,
  savePractice,
  spendItem,
  spendTravelCoins,
  track,
} from "@/lib/progress-service";
import { fulfillWishIfMatches, protectWishStreak } from "@/lib/retention-service";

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
    "pet",
    "travel",
    "use_item",
    "equip",
    "collect_egg",
    "graduate",
    "trick",
    "friend",
    "splash_puddle",
  ]),
  itemId: z.string().max(40).nullish(),
  island: z.string().max(20).optional(),
  trick: z.string().max(20).optional(),
  friendId: z.string().max(36).optional(),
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
  const itemId = parsed.data.itemId ?? null;
  const deeds: Deed[] = [];
  /** Lo que contará esta noche en su diario. */
  const memories: Memory[] = [];
  let result;
  let saved = false;
  let wishEvent: { kind: "travel" | "trick" | "pet" | "friend"; target?: string | null } | null = null;
  try {
  switch (parsed.data.action) {
    case "warm_egg":
      result = applyWarmEgg(pet, now);
      break;
    case "hatch":
      result = applyHatchEgg(pet, now);
      if (result.ok) {
        deeds.push("hatch");
        if (pet.palette !== "normal") deeds.push("rare");
        memories.push(["hatch"]);
        await addMoment(result.pet, "nacer", now);
      }
      break;
    case "feed_meal":
      result = applyFeed(pet, "meal", now);
      if (result.ok && !result.overfed) {
        deeds.push("feed");
        memories.push(["feed"]);
      }
      break;
    case "feed_snack":
      result = applyFeed(pet, "snack", now);
      if (result.ok && !result.overfed) {
        deeds.push("feed");
        memories.push(["feed"]);
      }
      break;
    case "clean":
      result = applyCleanPoop(pet, now);
      if (result.ok) {
        deeds.push("clean");
        memories.push(["clean"]);
      }
      break;
    case "heal":
      result = applyHeal(pet, now);
      if (result.ok && pet.isSick) memories.push(["heal"]);
      break;
    case "toggle_lights":
      result = applyToggleLights(pet, settings, now);
      break;
    case "toggle_pause":
      result = applyTogglePause(pet, now);
      if (result.ok && result.pet.status === "paused") {
        await protectWishStreak(user.id);
      }
      break;
    case "evolve":
      result = applyConfirmEvolution(pet, now);
      if (result.ok) {
        if (result.pet.stage === "adult") deeds.push("adult");
        memories.push(["evolve", getSpecies(result.pet.speciesId).name]);
        await addMoment(result.pet, "evolucionar", now);
      }
      break;
    case "pet":
      result = applyPetting(pet, now);
      if (result.ok) {
        deeds.push("pet");
        memories.push(["pet"]);
        wishEvent = { kind: "pet" };
      }
      break;
    case "travel": {
      const dest = parsed.data.island ?? "";
      const weather = isIsland(dest) ? getWeather(dayKey(now, user.timezone), dest) : null;
      const travelResult = applyTravel(pet, dest, now, { weather, coins: user.coins });
      result = travelResult;
      if (travelResult.ok) {
        await spendTravelCoins(user.id, travelResult.coinsCost ?? 0, travelResult.pet);
        saved = true;
        deeds.push("travel");
        memories.push(["travel", dest]);
        wishEvent = { kind: "travel", target: dest };
      }
      break;
    }
    case "use_item": {
      result = applyItem(pet, itemId ?? "", now);
      if (result.ok) {
        await spendItem(user, itemId!, result.pet);
        saved = true;
        if (!result.overfed) {
          if (ITEMS_BY_ID[itemId!].kind === "food") {
            deeds.push("feed", "special");
            memories.push([result.favorite ? "favorite" : "special", itemId!]);
          } else if (pet.isSick && !result.pet.isSick) memories.push(["heal"]);
          if (result.favorite) deeds.push("favorite");
        }
      } else {
        await persistPetState(result.pet); // Recuerda lo que no le gusta.
        if (itemId === pet.dislikedFood && result.pet.discoveries.includes("dislike")) memories.push(["refuse", itemId]);
      }
      break;
    }
    case "equip": {
      const allowed = itemId === null || (await ownsHat(user.id, itemId));
      result = {
        pet: allowed ? { ...pet, hat: itemId } : pet,
        ok: allowed,
        message: allowed ? "" : "Ese sombrero no está en tu mochila.",
      };
      break;
    }
    case "collect_egg":
      if (!pet.nestEgg) throw new GameError("El nido está vacío.");
      await collectNestEgg(pet, now, user.timezone);
      await addMoment(pet, "huevo", now);
      result = { pet: { ...pet, nestEgg: false }, ok: true, message: "¡Huevo guardado en la mochila!" };
      saved = true;
      deeds.push("egg");
      memories.push(["egg"]);
      break;
    case "trick": {
      const { trick } = parsed.data;
      if (!isTrick(trick)) throw new GameError("Ese truco no existe.");
      const practice = applyTrick(pet, trick, await getTrickPoints(pet, trick), now);
      result = practice;
      if (practice.ok) {
        deeds.push("trick");
        wishEvent = { kind: "trick" };
        if (practice.learned) deeds.push("learn");
        memories.push([practice.learned ? "learn" : "trick", trick]);
        if (practice.gain) {
          await savePractice(practice.pet, trick, practice.gain);
          saved = true;
        }
      }
      break;
    }
    case "friend":
      result = applyPlaydate(pet, now);
      if (result.ok) {
        memories.push(["friend", await savePlaydate(result.pet, parsed.data.friendId ?? "")]);
        saved = true;
        deeds.push("friend");
        wishEvent = { kind: "friend" };
      }
      break;
    case "graduate":
      result = applyGraduate(pet, now);
      if (result.ok) {
        if (!(await saveGraduation(result.pet))) throw new GameError("No se pudo graduar. Inténtalo de nuevo.");
        saved = true;
        await addMoment(result.pet, "graduar", now);
        deeds.push("graduate");
        if (user.difficulty === "extremo" && pet.extremeMinutes >= EXTREME_GRADUATE_MINUTES) deeds.push("graduate_extreme");
        memories.push(["graduate"]);
      }
      break;
    case "splash_puddle":
      result = applySplashPuddle(pet, now);
      break;
  }

  if (result.ok && !saved) {
    await persistPetState(result.pet);
  }
  if (result.ok && wishEvent) {
    const { pet: afterWish, wishMessage } = await fulfillWishIfMatches(user, result.pet, wishEvent, now);
    if (afterWish) result = { ...result, pet: afterWish };
    if (wishMessage) result = { ...result, message: [result.message, wishMessage].filter(Boolean).join(" ") };
  }
  await track(user, deeds, now);
  await remember(user, result.pet, memories, now);
  } catch (error) {
    if (!(error instanceof GameError)) throw error;
    return NextResponse.json({ ok: false, message: error.message, pet: petStateToDTO(pet, now) });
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
    overfed: result.overfed ?? null,
    pet: petStateToDTO(result.pet, now),
    unlockedSpecies,
    // Los mimos son muy frecuentes: no hace falta releerlo todo cada vez.
    progress: parsed.data.action === "pet" ? undefined : await getProgress(user, now),
  });
}
