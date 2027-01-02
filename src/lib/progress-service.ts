import crypto from "node:crypto";
import { and, count, desc, eq, gte, inArray, isNotNull, isNull, like, notLike, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  albumEntries,
  bestiaryUnlocks,
  diaryEntries,
  expeditions,
  inventoryItems,
  islandDecor,
  pets,
  storedEggs,
  userClaims,
  userCounters,
  users,
  visitNotes,
  type PetRow,
  type UserRow,
} from "@/db/schema";
import { HOME_ISLAND, isIsland, ISLANDS, type IslandId } from "@/lib/world/island-list";
import { dayKey, eventClaimKey, getEvent, getWeather } from "./game/calendar";
import { challengerClaimKey, getDailyChallenger } from "./game/challenger";
import { fits, slotsOf } from "./game/house";
import { coinsForGame, forSale, GAME_COINS_PER_DAY, ITEMS_BY_ID } from "./game/items";
import { addBond } from "./game/lifecycle";
import { ACHIEVEMENTS, getDailyMissions, MISSION_BOND, MISSION_BONUS, type Deed } from "./game/missions";
import { INHERIT_RARE_CHANCE, inheritGenes, isPalette, isTrait, makePersonality, RARE_PALETTES, SHOP_RARE_CHANCE } from "./game/personality";
import { pick } from "./game/random";
import { addXp } from "./game/simulation";
import { getEggSpeciesIdForLineage, getSpecies } from "./game/species";
import { friendKey, readBooks, trickKey, type TrickId } from "./game/tricks";
import type { AlbumEntryDTO, PetState, ProgressDTO, StoredEggDTO } from "./game/types";
import { effectiveRareChance, type ForageKind, RAIN_MUSHROOMS_PER_DAY, RARE_STARS_PER_DAY } from "./game/weather-effects";
import { createNewEgg, getSimulatedActivePet, persistPetState } from "./pet-service";
import { getTreasureCollection, getWishState } from "./retention-service";

type Db = ReturnType<typeof getDb>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export const MAX_PHOTOS = 24;
export const MAX_PHOTO_BYTES = 400_000;

/** Error que el jugador puede entender; se devuelve con código 400. */
export class GameError extends Error {}

export const affected = (result: unknown) => (result as [{ affectedRows: number }])[0].affectedRows;
export const palette = (value: string) => (isPalette(value) ? value : "normal");
export const traitOf = (row: Pick<PetRow, "id" | "trait">) => (isTrait(row.trait) ? row.trait : makePersonality(row.id).trait);
/** Isla donde vive una graduada. */
export const residence = (row: Pick<PetRow, "favoriteIsland" | "speciesId">): IslandId =>
  isIsland(row.favoriteIsland) ? row.favoriteIsland : HOME_ISLAND[getSpecies(row.speciesId).lineage];

export async function bump(tx: Tx, userId: string, key: string, amount: number) {
  await tx
    .insert(userCounters)
    .values({ userId, key, value: amount })
    .onDuplicateKeyUpdate({ set: { value: sql`${userCounters.value} + ${amount}` } });
}

export async function addItem(tx: Tx, userId: string, itemId: string, qty = 1) {
  await tx
    .insert(inventoryItems)
    .values({ userId, itemId, qty })
    .onDuplicateKeyUpdate({ set: { qty: sql`${inventoryItems.qty} + ${qty}` } });
}

async function takeItem(tx: Tx, userId: string, itemId: string) {
  const done = await tx
    .update(inventoryItems)
    .set({ qty: sql`${inventoryItems.qty} - 1` })
    .where(and(eq(inventoryItems.userId, userId), eq(inventoryItems.itemId, itemId), gte(inventoryItems.qty, 1)));
  if (!affected(done)) throw new GameError("Ya no te queda ninguno en la mochila.");
}

async function pay(tx: Tx, userId: string, amount: number) {
  await tx.update(users).set({ coins: sql`${users.coins} + ${amount}` }).where(eq(users.id, userId));
}

export async function grantCoins(userId: string, amount: number) {
  if (amount <= 0) return;
  await getDb().update(users).set({ coins: sql`${users.coins} + ${amount}` }).where(eq(users.id, userId));
}

/** Suma lo que acaba de hacer el jugador a sus misiones y logros. */
export async function track(user: UserRow, deeds: Deed[], now = new Date()) {
  if (!deeds.length) return;
  const today = `d:${dayKey(now, user.timezone)}:`;
  await getDb().transaction(async (tx) => {
    for (const deed of deeds) {
      await bump(tx, user.id, deed, 1);
      await bump(tx, user.id, today + deed, 1);
    }
  });
}

/** Monedas de un minijuego, con tope diario. Devuelve las que se cobraron. */
export async function payForGame(user: UserRow, won: boolean, score: number, now = new Date()) {
  const key = `d:${dayKey(now, user.timezone)}:coins`;
  return getDb().transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for("update");
    await bump(tx, user.id, key, 0);
    const [row] = await tx
      .select({ value: userCounters.value })
      .from(userCounters)
      .where(and(eq(userCounters.userId, user.id), eq(userCounters.key, key)))
      .for("update");
    const coins = Math.max(0, Math.min(coinsForGame(won, score), GAME_COINS_PER_DAY - (row?.value ?? 0)));
    if (coins) {
      await bump(tx, user.id, key, coins);
      await pay(tx, user.id, coins);
    }
    return coins;
  });
}

export async function getProgress(user: Pick<UserRow, "id" | "timezone">, now = new Date()): Promise<ProgressDTO> {
  const db = getDb();
  const day = dayKey(now, user.timezone);
  const today = `d:${day}:`;
  const [account, counterRows, todayRows, claimRows, items, eggs, decor, graduates, unlocks, trips, diary, mail] = await Promise.all([
    db.select({ coins: users.coins }).from(users).where(eq(users.id, user.id)),
    db.select().from(userCounters).where(and(eq(userCounters.userId, user.id), notLike(userCounters.key, "d:%"))),
    db.select().from(userCounters).where(and(eq(userCounters.userId, user.id), like(userCounters.key, `${today}%`))),
    db.select({ key: userClaims.key }).from(userClaims).where(eq(userClaims.userId, user.id)),
    db.select().from(inventoryItems).where(and(eq(inventoryItems.userId, user.id), gte(inventoryItems.qty, 1))),
    db.select().from(storedEggs).where(eq(storedEggs.userId, user.id)).orderBy(desc(storedEggs.createdAt)),
    db.select().from(islandDecor).where(eq(islandDecor.userId, user.id)),
    db
      .select()
      .from(pets)
      .where(and(eq(pets.userId, user.id), eq(pets.status, "graduated")))
      .orderBy(desc(pets.graduatedAt))
      .limit(100),
    db.select({ total: count() }).from(bestiaryUnlocks).where(eq(bestiaryUnlocks.userId, user.id)),
    db.select().from(expeditions).where(and(eq(expeditions.userId, user.id), isNull(expeditions.claimedAt))),
    db
      .select({ petId: diaryEntries.petId, day: diaryEntries.day })
      .from(diaryEntries)
      .where(and(eq(diaryEntries.userId, user.id), isNull(diaryEntries.readAt)))
      .orderBy(desc(diaryEntries.day))
      .limit(1),
    db.select({ total: count() }).from(visitNotes).where(and(eq(visitNotes.userId, user.id), isNull(visitNotes.seenAt))),
  ]);

  const counters: Record<string, number> = {};
  for (const row of [...counterRows, ...todayRows]) counters[row.key] = row.value;
  const { tricks, friends } = readBooks(counters);
  const claims = new Set(claimRows.map((c) => c.key));
  const missions = getDailyMissions(user.id, day).map((m) => ({
    id: m.id,
    label: m.label,
    goal: m.goal,
    coins: m.coins,
    progress: Math.min(m.goal, counters[today + m.deed] ?? 0),
    claimed: claims.has(`mission:${day}:${m.id}`),
  }));
  const event = getEvent(day);
  const known = unlocks[0]?.total ?? 0;
  const away = new Map(trips.map((t) => [t.petId, { island: t.island as IslandId, returnsAt: t.returnsAt.toISOString() }]));
  const dailyChallenger = getDailyChallenger(day);
  const [activePetRow] = await db
    .select({ island: pets.island, speciesId: pets.speciesId })
    .from(pets)
    .where(and(eq(pets.userId, user.id), inArray(pets.status, ["alive", "paused"])))
    .orderBy(desc(pets.bornAt))
    .limit(1);
  const currentIsland: IslandId = activePetRow
    ? (isIsland(activePetRow.island) ? activePetRow.island : HOME_ISLAND[getSpecies(activePetRow.speciesId).lineage])
    : "pradera";
  const [wish, treasures] = await Promise.all([
    getWishState(user, now, { currentIsland, hasResidents: graduates.length > 0 }),
    getTreasureCollection(user.id, day, counters),
  ]);

  return {
    coins: account[0]?.coins ?? 0,
    day,
    event: event && { id: event.id, name: event.name, gift: event.gift, claimed: claims.has(eventClaimKey(event, day)) },
    missions,
    bonus: { coins: MISSION_BONUS, ready: missions.every((m) => m.claimed), claimed: claims.has(`bonus:${day}`) },
    achievements: ACHIEVEMENTS.map((a) => ({
      id: a.id,
      label: a.label,
      goal: a.goal,
      coins: a.coins,
      progress: Math.min(a.goal, a.value(counters, known)),
      claimed: claims.has(`logro:${a.id}`),
    })),
    inventory: Object.fromEntries(items.map((i) => [i.itemId, i.qty])),
    eggs: eggs.map((e) => ({
      id: e.id,
      speciesId: e.speciesId,
      palette: palette(e.palette),
      origin: e.origin as StoredEggDTO["origin"],
      parentName: e.parentName,
      generation: e.generation,
    })),
    decor: decor.flatMap((d) => (isIsland(d.island) || d.island === "casa" ? [{ island: d.island, slot: d.slot, itemId: d.itemId }] : [])),
    residents: graduates.map((g) => ({
      id: g.id,
      name: g.name,
      speciesId: g.speciesId,
      palette: palette(g.palette),
      trait: traitOf(g),
      friendship: friends[g.id] ?? 0,
      island: residence(g),
      level: g.level,
      generation: g.generation,
      bornAt: g.bornAt.toISOString(),
      graduatedAt: (g.graduatedAt ?? g.lastSimulatedAt).toISOString(),
      trip: away.get(g.id) ?? null,
    })),
    tricks,
    diary: diary[0] ?? null,
    mail: mail[0]?.total ?? 0,
    challenger: {
      ...dailyChallenger,
      doneToday: claims.has(challengerClaimKey(day)),
    },
    weatherForage: {
      mushrooms: counters[`${today}forage:mushroom`] ?? 0,
      mushroomsMax: RAIN_MUSHROOMS_PER_DAY,
      stars: counters[`${today}forage:star`] ?? 0,
      starsMax: RARE_STARS_PER_DAY,
    },
    wish,
    treasures,
  };
}

export async function spendTravelCoins(userId: string, amount: number, pet: PetState): Promise<void> {
  await getDb().transaction(async (tx) => {
    if (amount > 0) {
      const paid = await tx
        .update(users)
        .set({ coins: sql`${users.coins} - ${amount}` })
        .where(and(eq(users.id, userId), gte(users.coins, amount)));
      if (!affected(paid)) throw new GameError(`Necesitas ${amount} monedas para el pasaje.`);
    }
    await persistPetState(pet, tx);
  });
}

export async function buyItem(user: UserRow, itemId: string, now = new Date()): Promise<string> {
  const item = ITEMS_BY_ID[itemId];
  if (!item || !forSale(item)) throw new GameError("Eso no está en la tienda.");
  if (item.event && getEvent(dayKey(now, user.timezone))?.id !== item.event)
    throw new GameError(`${item.name} solo se vende durante su fiesta.`);

  await getDb().transaction(async (tx) => {
    const paid = await tx
      .update(users)
      .set({ coins: sql`${users.coins} - ${item.price}` })
      .where(and(eq(users.id, user.id), gte(users.coins, item.price)));
    if (!affected(paid)) throw new GameError("No tienes monedas suficientes.");
    if (item.kind === "egg") {
      const pet = await getSimulatedActivePet(user, now);
      const currentIsland = pet ? pet.island ?? HOME_ISLAND[getSpecies(pet.speciesId).lineage] : "pradera";
      const weather = getWeather(dayKey(now, user.timezone), currentIsland);
      const chance = effectiveRareChance(SHOP_RARE_CHANCE, weather);
      await tx.insert(storedEggs).values({
        id: crypto.randomUUID(),
        userId: user.id,
        speciesId: getEggSpeciesIdForLineage("random"),
        palette: Math.random() < chance ? pick(RARE_PALETTES, Math.random()) : "normal",
        origin: "tienda",
        createdAt: now,
      });
    } else await addItem(tx, user.id, item.id);
  });
  return item.kind === "egg" ? "¡Huevo brillante guardado en la mochila!" : `${item.name}: guardado en la mochila.`;
}

export type ClaimKind = "mission" | "bonus" | "achievement" | "event";

export async function claimReward(user: UserRow, kind: ClaimKind, id: string, now = new Date()): Promise<string> {
  const progress = await getProgress(user, now);
  const day = progress.day;
  let key: string;
  let coins = 0;
  let gift: string | null = null;

  if (kind === "mission") {
    const mission = progress.missions.find((m) => m.id === id);
    if (!mission || mission.progress < mission.goal) throw new GameError("Esa misión aún no está completa.");
    key = `mission:${day}:${id}`;
    coins = mission.coins;
  } else if (kind === "bonus") {
    if (!progress.bonus.ready) throw new GameError("Cobra antes las tres misiones.");
    key = `bonus:${day}`;
    coins = progress.bonus.coins;
  } else if (kind === "achievement") {
    const achievement = progress.achievements.find((a) => a.id === id);
    if (!achievement || achievement.progress < achievement.goal) throw new GameError("Ese logro aún no está completo.");
    key = `logro:${id}`;
    coins = achievement.coins;
  } else {
    const event = getEvent(day);
    if (!event) throw new GameError("Hoy no hay ninguna fiesta.");
    key = eventClaimKey(event, day);
    gift = event.gift;
  }

  await getDb().transaction(async (tx) => {
    const claimed = await tx.insert(userClaims).ignore().values({ userId: user.id, key, claimedAt: now });
    if (!affected(claimed)) throw new GameError("Ya lo habías recogido.");
    if (coins) await pay(tx, user.id, coins);
    if (gift) await addItem(tx, user.id, gift);
    if (kind === "mission") await bump(tx, user.id, "missions", 1);
    // Los contadores de días pasados ya no sirven.
    if (kind === "bonus")
      await tx
        .delete(userCounters)
        .where(and(eq(userCounters.userId, user.id), like(userCounters.key, "d:%"), notLike(userCounters.key, `d:${day}:%`)));
  });

  if (kind === "mission") {
    const pet = await getSimulatedActivePet(user, now);
    if (pet && pet.status === "alive" && pet.stage !== "egg") await persistPetState(addBond(pet, MISSION_BOND, now));
  }
  return gift ? `Regalo recogido: ${ITEMS_BY_ID[gift].name}.` : `+${coins} monedas.`;
}

export async function placeDecor(user: UserRow, island: string, slot: number, itemId: string | null) {
  if (!(island === "casa" || ISLANDS.some((i) => i.id === island)) || !(slot in slotsOf(island)))
    throw new GameError("Ese sitio no existe.");
  const here = and(eq(islandDecor.userId, user.id), eq(islandDecor.island, island), eq(islandDecor.slot, slot));
  await getDb().transaction(async (tx) => {
    if (itemId === null) {
      await tx.delete(islandDecor).where(here);
      return;
    }
    if (!fits(island, slot, itemId)) throw new GameError("Eso no cabe en ese sitio.");
    const [owned] = await tx
      .select({ qty: inventoryItems.qty })
      .from(inventoryItems)
      .where(and(eq(inventoryItems.userId, user.id), eq(inventoryItems.itemId, itemId)))
      .for("update");
    await tx.delete(islandDecor).where(here);
    const used = await tx
      .select({ total: count() })
      .from(islandDecor)
      .where(and(eq(islandDecor.userId, user.id), eq(islandDecor.itemId, itemId)));
    if ((owned?.qty ?? 0) <= (used[0]?.total ?? 0)) throw new GameError("No te quedan más sin colocar.");
    await tx.insert(islandDecor).values({ userId: user.id, island, slot, itemId });
    await bump(tx, user.id, island === "casa" ? "room" : "decor", 1);
  });
}

/** Gasta un objeto y guarda a la mascota a la vez: o pasan las dos cosas o ninguna. */
export async function spendItem(user: UserRow, itemId: string, pet: PetState) {
  await getDb().transaction(async (tx) => {
    await takeItem(tx, user.id, itemId);
    await persistPetState(pet, tx);
  });
}

/** Puntos que lleva una mascota en un truco. */
export async function getTrickPoints(pet: PetState, trick: TrickId): Promise<number> {
  const [row] = await getDb()
    .select({ value: userCounters.value })
    .from(userCounters)
    .where(and(eq(userCounters.userId, pet.userId), eq(userCounters.key, trickKey(pet.id, trick))));
  return row?.value ?? 0;
}

/** Guarda la práctica y el cansancio a la vez. */
export async function savePractice(pet: PetState, trick: TrickId, gain: number) {
  await getDb().transaction(async (tx) => {
    await bump(tx, pet.userId, trickKey(pet.id, trick), gain);
    await persistPetState(pet, tx);
  });
}

/** Apunta un rato de juego con una graduada del jugador. Devuelve su nombre. */
export async function savePlaydate(pet: PetState, friendId: string): Promise<string> {
  return getDb().transaction(async (tx) => {
    const [friend] = await tx
      .select({ name: pets.name })
      .from(pets)
      .where(and(eq(pets.id, friendId), eq(pets.userId, pet.userId), eq(pets.status, "graduated")));
    if (!friend) throw new GameError("Esa mascota no vive en tu Santuario.");
    await bump(tx, pet.userId, friendKey(friendId), 1);
    await persistPetState(pet, tx);
    return friend.name;
  });
}

export async function ownsHat(userId: string, itemId: string): Promise<boolean> {
  if (ITEMS_BY_ID[itemId]?.kind !== "hat") return false;
  const [row] = await getDb()
    .select({ qty: inventoryItems.qty })
    .from(inventoryItems)
    .where(and(eq(inventoryItems.userId, userId), eq(inventoryItems.itemId, itemId)));
  return (row?.qty ?? 0) > 0;
}

/** Pasa el huevo del nido a la mochila. Solo si la mascota sigue viva. */
export async function collectNestEgg(pet: PetState, now = new Date(), timezone = "UTC"): Promise<void> {
  const genes = inheritGenes(pet);
  const currentIsland = pet.island ?? HOME_ISLAND[getSpecies(pet.speciesId).lineage];
  const weather = getWeather(dayKey(now, timezone), currentIsland);
  if (genes.palette === "normal" && Math.random() < Math.max(0, effectiveRareChance(INHERIT_RARE_CHANCE, weather) - INHERIT_RARE_CHANCE)) {
    genes.palette = pick(RARE_PALETTES, Math.random());
  }
  await getDb().transaction(async (tx) => {
    const taken = await tx
      .update(pets)
      .set({ nestEgg: false })
      .where(and(eq(pets.id, pet.id), eq(pets.nestEgg, true), eq(pets.status, "alive")));
    if (!affected(taken)) throw new GameError("El nido está vacío.");
    await tx.insert(storedEggs).values({
      id: crypto.randomUUID(),
      userId: pet.userId,
      speciesId: getEggSpeciesIdForLineage(getSpecies(pet.speciesId).lineage),
      palette: genes.palette,
      trait: genes.trait ?? null,
      favoriteFood: genes.favoriteFood ?? null,
      favoriteIsland: genes.favoriteIsland ?? null,
      origin: "herencia",
      parentName: pet.name,
      generation: pet.generation + 1,
      createdAt: now,
    });
  });
}

/** Saca un huevo de la mochila y lo pone en el nido. */
export async function incubateStoredEgg(user: UserRow, eggId: string, name: string): Promise<PetState> {
  return getDb().transaction(async (tx) => {
    // Bloquea la cuenta: dos peticiones a la vez no pueden dejar dos mascotas.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for("update");
    const active = await tx
      .select({ id: pets.id })
      .from(pets)
      .where(and(eq(pets.userId, user.id), inArray(pets.status, ["alive", "paused"])))
      .limit(1);
    if (active[0]) throw new GameError("Ya tienes una mascota activa.");
    const [egg] = await tx
      .select()
      .from(storedEggs)
      .where(and(eq(storedEggs.id, eggId), eq(storedEggs.userId, user.id)));
    if (!egg) throw new GameError("Ese huevo ya no está en la mochila.");
    await tx.delete(storedEggs).where(eq(storedEggs.id, egg.id));
    return createNewEgg(user.id, name, egg, tx);
  });
}

/** Cierra la crianza. Devuelve falso si otra petición ya la había cerrado. */
export async function saveGraduation(pet: PetState): Promise<boolean> {
  const done = await getDb()
    .update(pets)
    .set({ status: "graduated", graduatedAt: pet.graduatedAt, hat: null, favoriteIsland: pet.favoriteIsland })
    .where(and(eq(pets.id, pet.id), eq(pets.status, "alive"), eq(pets.nestEgg, false)));
  return affected(done) === 1;
}

// ── Álbum ─────────────────────────────────────────────────

export async function addMoment(
  pet: PetState,
  kind: AlbumEntryDTO["kind"],
  now = new Date(),
  photo?: { type: string; data: Buffer }
) {
  await getDb().insert(albumEntries).values({
    id: crypto.randomUUID(),
    userId: pet.userId,
    kind,
    petName: pet.name,
    speciesId: pet.speciesId,
    palette: pet.palette,
    createdAt: now,
    imageType: photo?.type ?? null,
    image: photo?.data ?? null,
  });
}

export async function countPhotos(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: count() })
    .from(albumEntries)
    .where(and(eq(albumEntries.userId, userId), isNotNull(albumEntries.imageType)));
  return row?.total ?? 0;
}

export async function getAlbum(userId: string): Promise<AlbumEntryDTO[]> {
  const rows = await getDb()
    .select({
      id: albumEntries.id,
      kind: albumEntries.kind,
      petName: albumEntries.petName,
      speciesId: albumEntries.speciesId,
      palette: albumEntries.palette,
      createdAt: albumEntries.createdAt,
      imageType: albumEntries.imageType,
      island: albumEntries.island,
    })
    .from(albumEntries)
    .where(eq(albumEntries.userId, userId))
    .orderBy(desc(albumEntries.createdAt))
    .limit(200);
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind as AlbumEntryDTO["kind"],
    petName: r.petName,
    speciesId: r.speciesId,
    palette: palette(r.palette),
    createdAt: r.createdAt.toISOString(),
    hasImage: r.imageType !== null,
    island: isIsland(r.island) ? r.island : null,
  }));
}

/** Lee una foto en base64 y comprueba que de verdad sea una imagen. */
export function parsePhoto(dataUrl: string): { type: string; data: Buffer } {
  const match = /^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new GameError("La foto no se pudo leer.");
  const data = Buffer.from(match[2], "base64");
  if (data.length > MAX_PHOTO_BYTES) throw new GameError("La foto pesa demasiado.");
  const type =
    data[0] === 0xff && data[1] === 0xd8
      ? "image/jpeg"
      : data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP"
        ? "image/webp"
        : data.toString("latin1", 1, 4) === "PNG"
          ? "image/png"
          : null;
  if (!type) throw new GameError("La foto no se pudo leer.");
  return { type, data };
}

/** Resuelve el duelo diario contra la mascota retadora (1 intento por día). */
export async function resolveChallengerDuel(
  user: UserRow,
  won: boolean,
  styleBonus: boolean,
  now = new Date()
): Promise<{
  coins: number;
  xp: number;
  bond: number;
  message: string;
  pet: PetState | null;
}> {
  const day = dayKey(now, user.timezone);
  const challenger = getDailyChallenger(day);
  const key = challengerClaimKey(day);
  const coins = won ? challenger.rewardCoins + (styleBonus ? 5 : 0) : challenger.loseCoins;
  const xp = won ? challenger.winXp + (styleBonus ? 6 : 0) : challenger.loseXp;
  const bond = won ? challenger.winBond : 2;

  await getDb().transaction(async (tx) => {
    // Primero la cuenta: así dos pulsaciones a la vez esperan turno en vez de bloquearse.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for("update");
    const claimed = await tx.insert(userClaims).ignore().values({ userId: user.id, key, claimedAt: now });
    if (!affected(claimed)) throw new GameError("Ya jugaste el duelo de hoy. ¡Vuelve mañana!");
    await pay(tx, user.id, coins);
  });

  let pet = await getSimulatedActivePet(user, now);
  if (pet && pet.status === "alive" && pet.stage !== "egg") {
    pet = addBond(addXp(pet, xp), bond, now);
    pet.happiness = Math.min(100, Math.round(pet.happiness + (won ? 14 : 6)));
    await persistPetState(pet);
  }
  await track(user, won ? ["play", "win"] : ["play"], now);

  const message = won
    ? `¡Abriste el cofre de ${challenger.name}! +${coins} monedas · +${xp} XP · +${bond} vínculo${styleBonus ? " (bonus de estilo)" : ""}`
    : `${challenger.name} ganó esta vez, pero te dio +${coins} monedas · +${xp} XP. ¡Mañana habrá revancha!`;

  return { coins, xp, bond, message, pet };
}

/** Recoge una seta (lluvia) o estrella (clima raro) de la isla con tope diario. */
export async function collectWeatherForage(
  user: UserRow,
  kind: ForageKind,
  now = new Date()
): Promise<{
  coins: number;
  xp: number;
  message: string;
  pet: PetState | null;
}> {
  const day = dayKey(now, user.timezone);
  const key = `d:${day}:forage:${kind}`;
  const cap = kind === "mushroom" ? RAIN_MUSHROOMS_PER_DAY : RARE_STARS_PER_DAY;
  const coins = kind === "mushroom" ? 6 : 9;
  const xp = kind === "mushroom" ? 6 : 12;

  await getDb().transaction(async (tx) => {
    // Primero la cuenta: así dos pulsaciones a la vez esperan turno en vez de bloquearse.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for("update");
    await bump(tx, user.id, key, 0);
    const [row] = await tx
      .select({ value: userCounters.value })
      .from(userCounters)
      .where(and(eq(userCounters.userId, user.id), eq(userCounters.key, key)))
      .for("update");
    if ((row?.value ?? 0) >= cap) {
      throw new GameError(
        kind === "mushroom"
          ? "Ya recogiste todas las setas de hoy."
          : "Ya recogiste todas las estrellas de hoy."
      );
    }
    await bump(tx, user.id, key, 1);
    await pay(tx, user.id, coins);
  });

  let pet = await getSimulatedActivePet(user, now);
  if (pet && pet.status === "alive" && pet.stage !== "egg") {
    pet = addXp(pet, xp);
    pet.happiness = Math.min(100, Math.round(pet.happiness + (kind === "star" ? 6 : 4)));
    await persistPetState(pet);
  }

  return {
    coins,
    xp,
    message:
      kind === "mushroom"
        ? `🍄 ¡Seta recogida! +${coins} monedas · +${xp} XP`
        : `⭐ ¡Estrella recogida! +${coins} monedas · +${xp} XP`,
    pet,
  };
}
