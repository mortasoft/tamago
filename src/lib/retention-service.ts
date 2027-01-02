import crypto from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  storedEggs,
  userClaims,
  userCounters,
  users,
  userTreasures,
  userWishes,
  type UserRow,
} from "@/db/schema";
import { HOME_ISLAND, type IslandId } from "@/lib/world/island-list";
import { dayKey, getWeather } from "./game/calendar";
import { ITEMS_BY_ID } from "./game/items";
import { addBond } from "./game/lifecycle";
import { pick } from "./game/random";
import { RARE_PALETTES } from "./game/personality";
import { addXp, getLocalHour } from "./game/simulation";
import { getEggSpeciesIdForLineage, getSpecies } from "./game/species";
import {
  ALBUM_COMPLETE_COINS,
  ALBUM_COMPLETE_HAT,
  DUPLICATE_COINS,
  ISLAND_COMPLETE_COINS,
  ISLAND_REWARD_ITEM,
  isTreasureIsland,
  rollTreasure,
  TREASURE_ISLANDS,
  TREASURES,
  TREASURES_DAILY_CAP_PER_ISLAND,
  type TreasureDef,
  type TreasureIsland,
} from "./game/treasures";
import type { PetState, TreasureCollectionDTO, WishDTO } from "./game/types";
import {
  computeNextWishStreak,
  MAX_WISHES_PER_DAY,
  pickWish,
  WISH_BOND,
  WISH_COINS,
  WISH_COOLDOWN_MS,
  WISH_STREAK_BONUS_COINS,
  WISH_STREAK_MILESTONE,
  WISH_XP,
  wishMatches,
  type WishKind,
} from "./game/wishes";
import { persistPetState } from "./pet-service";
import { addItem, affected, bump, GameError } from "./progress-service";

/** Marca la racha como protegida cuando la mascota entra en la Guardería. */
export async function protectWishStreak(userId: string): Promise<void> {
  const db = getDb();
  await db
    .insert(userWishes)
    .values({ userId, day: "", completedToday: 0, streak: 0, daycareProtected: true })
    .onDuplicateKeyUpdate({ set: { daycareProtected: true } });
}

/** Obtiene (y si corresponde, genera) el deseo activo del usuario. */
export async function getWishState(
  user: Pick<UserRow, "id" | "timezone">,
  now: Date,
  context: { currentIsland: IslandId; hasResidents: boolean }
): Promise<WishDTO> {
  const db = getDb();
  const today = dayKey(now, user.timezone);
  const [row] = await db.select().from(userWishes).where(eq(userWishes.userId, user.id)).limit(1);

  let completedToday = row?.day === today ? row.completedToday : 0;
  let activeKind = row?.day === today ? (row.activeKind as WishKind | null) : null;
  let activeTarget = row?.day === today ? row.activeTarget : null;
  let activeLabel = row?.day === today ? row.activeLabel : null;
  let nextWishAt = row?.day === today ? row.nextWishAt : null;
  const streak = row?.streak ?? 0;

  const canSpawn =
    completedToday < MAX_WISHES_PER_DAY &&
    !activeKind &&
    (!nextWishAt || now.getTime() >= nextWishAt.getTime());

  if (canSpawn) {
    const spec = pickWish(`${user.id}:${today}:${completedToday}`, {
      currentIsland: context.currentIsland,
      hasResidents: context.hasResidents,
      previousKind: (row?.activeKind as WishKind | null) ?? null,
    });
    activeKind = spec.kind;
    activeTarget = spec.target;
    activeLabel = spec.label;
    nextWishAt = null;
    await db
      .insert(userWishes)
      .values({
        userId: user.id,
        day: today,
        completedToday,
        activeKind,
        activeTarget,
        activeLabel,
        nextWishAt: null,
        streak,
        lastStreakDay: row?.lastStreakDay ?? null,
        daycareProtected: row?.daycareProtected ?? false,
      })
      .onDuplicateKeyUpdate({
        set: {
          day: today,
          completedToday,
          activeKind,
          activeTarget,
          activeLabel,
          nextWishAt: null,
        },
      });
  } else if (row && row.day !== today) {
    await db
      .update(userWishes)
      .set({ day: today, completedToday: 0, activeKind: null, activeTarget: null, activeLabel: null, nextWishAt: null })
      .where(eq(userWishes.userId, user.id));
    completedToday = 0;
  }

  return {
    active: activeKind && activeLabel ? { kind: activeKind, target: activeTarget ?? null, label: activeLabel } : null,
    completedToday,
    maxPerDay: MAX_WISHES_PER_DAY,
    nextWishAt: nextWishAt ? nextWishAt.toISOString() : null,
    streak,
    streakGoal: WISH_STREAK_MILESTONE,
  };
}

/**
 * Si el evento coincide con el deseo activo de la mascota, lo cumple,
 * entrega monedas/vínculo/XP, avanza la racha diaria y premia cada 7 días.
 */
export async function fulfillWishIfMatches(
  user: Pick<UserRow, "id" | "timezone">,
  pet: PetState | null,
  event: { kind: WishKind; target?: string | null },
  now: Date
): Promise<{ pet: PetState | null; wishMessage: string | null }> {
  if (!pet || pet.status !== "alive" || pet.stage === "egg") {
    return { pet, wishMessage: null };
  }
  const db = getDb();
  const today = dayKey(now, user.timezone);
  const [row] = await db.select().from(userWishes).where(eq(userWishes.userId, user.id)).limit(1);
  if (!row || row.day !== today || !row.activeKind) {
    return { pet, wishMessage: null };
  }
  if (!wishMatches({ kind: row.activeKind as WishKind, target: row.activeTarget }, event)) {
    return { pet, wishMessage: null };
  }

  const nextCompleted = row.completedToday + 1;
  const nextWishAt = nextCompleted < MAX_WISHES_PER_DAY ? new Date(now.getTime() + WISH_COOLDOWN_MS) : null;
  const { streak, incremented } = computeNextWishStreak(
    row.streak,
    row.lastStreakDay ?? null,
    today,
    Boolean(row.daycareProtected)
  );
  const hitMilestone = incremented && streak > 0 && streak % WISH_STREAK_MILESTONE === 0;
  const totalCoins = WISH_COINS + (hitMilestone ? WISH_STREAK_BONUS_COINS : 0);

  await db.transaction(async (tx) => {
    await tx
      .update(userWishes)
      .set({
        completedToday: nextCompleted,
        activeKind: null,
        activeTarget: null,
        activeLabel: null,
        nextWishAt,
        streak,
        lastStreakDay: today,
        daycareProtected: false,
      })
      .where(eq(userWishes.userId, user.id));

    await tx
      .update(users)
      .set({ coins: sql`${users.coins} + ${totalCoins}` })
      .where(eq(users.id, user.id));

    if (hitMilestone) {
      await tx.insert(storedEggs).values({
        id: crypto.randomUUID(),
        userId: user.id,
        speciesId: getEggSpeciesIdForLineage("random"),
        palette: pick(RARE_PALETTES, Math.random()),
        origin: "tienda",
        createdAt: now,
      });
    }
  });

  const updatedPet = addBond(addXp(pet, WISH_XP), WISH_BOND, now);
  await persistPetState(updatedPet);

  const wishMessage = hitMilestone
    ? `¡Deseo cumplido (+${WISH_COINS} monedas) y racha de ${streak} días! Premio: +${WISH_STREAK_BONUS_COINS} monedas y un huevo raro en tu mochila.`
    : `¡Deseo cumplido! +${WISH_COINS} monedas, +${WISH_XP} XP y +${WISH_BOND} vínculo (racha: ${streak} ${streak === 1 ? "día" : "días"}).`;

  return { pet: updatedPet, wishMessage };
}

/** Construye el estado del Álbum de tesoros para ProgressDTO. */
export async function getTreasureCollection(
  userId: string,
  day: string,
  todayCounters: Record<string, number>
): Promise<TreasureCollectionDTO> {
  const db = getDb();
  const rows = await db.select().from(userTreasures).where(eq(userTreasures.userId, userId));
  const byId = new Map(rows.map((r) => [r.treasureId, r]));

  const entries = TREASURES.map((t) => {
    const hit = byId.get(t.id);
    return {
      ...t,
      found: Boolean(hit),
      count: hit?.count ?? 0,
      firstFoundAt: hit ? hit.firstFoundAt.toISOString() : null,
    };
  });

  const dailyFoundByIsland: Record<string, number> = {};
  for (const isl of TREASURE_ISLANDS) {
    dailyFoundByIsland[isl] = todayCounters[`d:${day}:treasure:${isl}`] ?? 0;
  }

  return {
    entries,
    foundCount: rows.length,
    totalCount: TREASURES.length,
    dailyFoundByIsland,
    dailyCap: TREASURES_DAILY_CAP_PER_ISLAND,
  };
}

export interface TreasureDropResult {
  treasure: TreasureDef;
  isNew: boolean;
  coinsAwarded: number;
  message: string;
  milestoneMessage: string | null;
}

/**
 * Recolecta un tesoro en la isla (desde 3D forage, minijuego o expedición).
 * Duplicados se convierten en monedas y completar isla/álbum da recompensas exclusivas.
 */
export async function collectTreasure(
  user: Pick<UserRow, "id" | "timezone">,
  islandInput: IslandId,
  source: "forage" | "minigame" | "expedition",
  now = new Date()
): Promise<TreasureDropResult | null> {
  if (!isTreasureIsland(islandInput)) {
    if (source === "forage") throw new GameError("Aquí no hay tesoros escondidos.");
    return null;
  }
  const island: TreasureIsland = islandInput;
  const db = getDb();
  const day = dayKey(now, user.timezone);
  const counterKey = `d:${day}:treasure:${island}`;
  const weather = getWeather(day, island);
  const hour = getLocalHour(now, user.timezone);

  const existing = await db.select().from(userTreasures).where(eq(userTreasures.userId, user.id));
  const ownedIds = new Set(existing.map((r) => r.treasureId));

  if (source === "forage") {
    const [cnt] = await db
      .select({ value: userCounters.value })
      .from(userCounters)
      .where(and(eq(userCounters.userId, user.id), eq(userCounters.key, counterKey)))
      .limit(1);
    if ((cnt?.value ?? 0) >= TREASURES_DAILY_CAP_PER_ISLAND) {
      throw new GameError("Ya recogiste todos los tesoros de esta isla por hoy. ¡Prueba otra isla o vuelve mañana!");
    }
  }

  const dropped = rollTreasure(island, weather, hour, source, ownedIds);
  if (!dropped) return null;

  const isNew = !ownedIds.has(dropped.id);
  const duplicateCoins = isNew ? 0 : DUPLICATE_COINS[dropped.rarity];
  const newOwned = new Set(ownedIds);
  newOwned.add(dropped.id);

  let milestoneMessage: string | null = null;
  let bonusCoins = 0;

  await db.transaction(async (tx) => {
    if (source === "forage") {
      await bump(tx, user.id, counterKey, 1);
    }

    await tx
      .insert(userTreasures)
      .values({ userId: user.id, treasureId: dropped.id, count: 1, firstFoundAt: now })
      .onDuplicateKeyUpdate({ set: { count: sql`${userTreasures.count} + 1` } });

    if (duplicateCoins > 0) {
      await tx.update(users).set({ coins: sql`${users.coins} + ${duplicateCoins}` }).where(eq(users.id, user.id));
    }

    // Hito 1: completar los 4 tesoros de esta isla
    const islandTreasures = TREASURES.filter((t) => t.island === island);
    if (islandTreasures.every((t) => newOwned.has(t.id))) {
      const claimKey = `treasure_island:${island}`;
      const inserted = await tx
        .insert(userClaims)
        .values({ userId: user.id, key: claimKey, claimedAt: now })
        .onDuplicateKeyUpdate({ set: { key: sql`${userClaims.key}` } });
      if (affected(inserted) === 1) {
        const rewardItem = ISLAND_REWARD_ITEM[island];
        bonusCoins += ISLAND_COMPLETE_COINS;
        await tx.update(users).set({ coins: sql`${users.coins} + ${ISLAND_COMPLETE_COINS}` }).where(eq(users.id, user.id));
        await addItem(tx, user.id, rewardItem, 1);
        const itemName = ITEMS_BY_ID[rewardItem]?.name ?? rewardItem;
        milestoneMessage = `¡Completaste los tesoros de ${island}! Premio: +${ISLAND_COMPLETE_COINS} monedas y ${itemName}.`;
      }
    }

    // Hito 2: completar los 20 tesoros del álbum
    if (newOwned.size >= TREASURES.length) {
      const albumKey = "treasure_album:complete";
      const inserted = await tx
        .insert(userClaims)
        .values({ userId: user.id, key: albumKey, claimedAt: now })
        .onDuplicateKeyUpdate({ set: { key: sql`${userClaims.key}` } });
      if (affected(inserted) === 1) {
        bonusCoins += ALBUM_COMPLETE_COINS;
        await tx.update(users).set({ coins: sql`${users.coins} + ${ALBUM_COMPLETE_COINS}` }).where(eq(users.id, user.id));
        await addItem(tx, user.id, ALBUM_COMPLETE_HAT, 1);
        await tx.insert(storedEggs).values({
          id: crypto.randomUUID(),
          userId: user.id,
          speciesId: getEggSpeciesIdForLineage("random"),
          palette: pick(RARE_PALETTES, Math.random()),
          origin: "expedicion",
          createdAt: now,
        });
        milestoneMessage = `¡Álbum de tesoros completo (20/20)! Premio: +${ALBUM_COMPLETE_COINS} monedas, Corona dorada y un huevo raro.`;
      }
    }
  });

  const message = isNew
    ? `¡Nuevo tesoro! ${dropped.icon} ${dropped.name} añadido al Álbum.`
    : `${dropped.icon} ${dropped.name} repetido → +${duplicateCoins} monedas.`;

  return {
    treasure: dropped,
    isNew,
    coinsAwarded: duplicateCoins + bonusCoins,
    message,
    milestoneMessage,
  };
}

/** Helper para resolver la isla actual de una mascota viva. */
export function resolvePetIsland(pet: PetState | null): IslandId {
  if (!pet) return "pradera";
  return pet.island ?? HOME_ISLAND[getSpecies(pet.speciesId).lineage];
}
