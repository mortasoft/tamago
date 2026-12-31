import { and, desc, eq, isNotNull, like, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { islandDecor, pets, userClaims, userCounters, users, type UserRow } from "@/db/schema";
import { dayKey } from "@/lib/game/calendar";
import { addBond } from "@/lib/game/lifecycle";
import { getMood, type Mood } from "@/lib/game/mood";
import { isPalette, type PaletteId } from "@/lib/game/personality";
import { getLocalHour } from "@/lib/game/simulation";
import { getSpecies } from "@/lib/game/species";
import type { DecorDTO, ResidentDTO, Stage } from "@/lib/game/types";
import { getSimulatedActivePet } from "@/lib/pet-service";
import { createVisitCode, normalizeVisitCode, verifyVisitCode, visitCodePrefix } from "@/lib/visit-code";
import { HOME_ISLAND, isIsland, type IslandId } from "@/lib/world/island-list";

export interface VisitIslandDTO {
  code: string;
  hostName: string;
  isOwn: boolean;
  /** Solo dan monedas los regalos con sesión: sin ella, borrar las cookies daría monedas sin límite. */
  giftHasCoins: boolean;
  day: string;
  hour: number;
  island: IslandId;
  pet: {
    name: string;
    speciesId: string;
    speciesName: string;
    stage: Stage;
    mood: Mood;
    level: number;
    palette: PaletteId;
    hat: string | null;
    asleep: boolean;
    paused: boolean;
    eggProgress: number;
  } | null;
  decor: DecorDTO[];
  residents: Array<Pick<ResidentDTO, "id" | "name" | "speciesId" | "palette">>;
  giftSentToday: boolean;
  giftsReceived: number;
}

const HOST_GIFT_COINS = 5;
const VISITOR_GIFT_COINS = 3;

export async function findHostByCode(rawCode: string): Promise<{ user: UserRow; code: string } | null> {
  const code = normalizeVisitCode(rawCode);
  if (!code) return null;
  const prefix = visitCodePrefix(code);
  const candidates = await getDb()
    .select()
    .from(users)
    .where(like(users.id, `${prefix}%`))
    .limit(5);
  const match = candidates.find((u) => verifyVisitCode(u.id, code));
  if (!match) return null;
  return { user: match, code: createVisitCode(match.id) };
}

export async function getVisitGiftsReceived(userId: string): Promise<number> {
  const rows = await getDb()
    .select({ value: userCounters.value })
    .from(userCounters)
    .where(and(eq(userCounters.userId, userId), eq(userCounters.key, "visit_gifts")))
    .limit(1);
  return rows[0]?.value ?? 0;
}

export async function getVisitIsland(
  rawCode: string,
  visitorId: string | null,
  visitorUserId: string | null,
  now = new Date()
): Promise<VisitIslandDTO | null> {
  const found = await findHostByCode(rawCode);
  if (!found) return null;
  const { user: host, code } = found;
  const db = getDb();

  const pet = await getSimulatedActivePet(host, now);
  const alive = pet && pet.status !== "dead" ? pet : null;
  const isPaused = alive?.status === "paused";
  const homeIsland: IslandId = alive
    ? alive.speciesId === "egg"
      ? "pradera"
      : HOME_ISLAND[getSpecies(alive.speciesId).lineage]
    : "pradera";
  const island: IslandId = isPaused ? "guarderia" : (alive && isIsland(alive.island) ? alive.island : homeIsland);

  const [decorRows, resRows, giftsReceived, claimRows] = await Promise.all([
    db
      .select()
      .from(islandDecor)
      .where(and(eq(islandDecor.userId, host.id), eq(islandDecor.island, island))),
    db
      .select()
      .from(pets)
      .where(and(eq(pets.userId, host.id), eq(pets.status, "graduated"), isNotNull(pets.graduatedAt)))
      .orderBy(desc(pets.graduatedAt))
      .limit(12),
    getVisitGiftsReceived(host.id),
    visitorId
      ? db
          .select({ key: userClaims.key })
          .from(userClaims)
          .where(and(eq(userClaims.userId, host.id), eq(userClaims.key, `v:${dayKey(now, host.timezone)}:${visitorId}`)))
          .limit(1)
      : Promise.resolve([]),
  ]);

  const residents = resRows
    .filter((r) => (isIsland(r.island) ? r.island : HOME_ISLAND[getSpecies(r.speciesId).lineage]) === island)
    .slice(0, 3)
    .map((r) => ({
      id: r.id,
      name: r.name,
      speciesId: r.speciesId,
      palette: isPalette(r.palette) ? r.palette : "normal",
    }));

  const decor: DecorDTO[] = decorRows.map((d) => ({
    island: d.island as IslandId,
    slot: d.slot,
    itemId: d.itemId,
  }));

  return {
    code,
    hostName: host.name.split(" ")[0] || host.name,
    isOwn: visitorUserId === host.id,
    giftHasCoins: visitorUserId !== null,
    day: dayKey(now, host.timezone),
    hour: getLocalHour(now, host.timezone),
    island,
    pet: alive
      ? {
          name: alive.name,
          speciesId: alive.speciesId,
          speciesName: getSpecies(alive.speciesId).name,
          stage: alive.stage,
          mood: getMood(alive),
          level: alive.level,
          palette: isPalette(alive.palette) ? alive.palette : "normal",
          hat: alive.hat,
          asleep: Boolean(alive.isSleeping && !isPaused),
          paused: Boolean(isPaused),
          eggProgress: alive.eggProgress,
        }
      : null,
    decor,
    residents,
    giftSentToday: claimRows.length > 0,
    giftsReceived,
  };
}

export async function sendVisitGift(
  rawCode: string,
  visitorId: string,
  visitorUserId: string | null,
  now = new Date()
): Promise<{
  ok: boolean;
  alreadySent?: boolean;
  message: string;
  hostCoinsAdded?: number;
  visitorCoinsAdded?: number;
}> {
  const found = await findHostByCode(rawCode);
  if (!found) return { ok: false, message: "No encontramos esa isla." };
  const { user: host } = found;
  if (visitorUserId === host.id) {
    return { ok: false, message: "No puedes enviarte un regalo a tu propia isla." };
  }

  const claimKey = `v:${dayKey(now, host.timezone)}:${visitorId}`.slice(0, 60);
  const db = getDb();

  try {
    await db.transaction(async (tx) => {
      await tx.insert(userClaims).values({ userId: host.id, key: claimKey, claimedAt: now });
      await tx
        .insert(userCounters)
        .values({ userId: host.id, key: "visit_gifts", value: 1 })
        .onDuplicateKeyUpdate({ set: { value: sql`${userCounters.value} + 1` } });
      // Sin sesión no hay monedas: el visitante anónimo solo se reconoce por una cookie que puede borrar.
      if (visitorUserId) {
        await tx
          .update(users)
          .set({ coins: sql`${users.coins} + ${HOST_GIFT_COINS}` })
          .where(eq(users.id, host.id));
        await tx
          .update(users)
          .set({ coins: sql`${users.coins} + ${VISITOR_GIFT_COINS}` })
          .where(eq(users.id, visitorUserId));
      }
    });
  } catch (err) {
    const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "ER_DUP_ENTRY") {
      return { ok: true, alreadySent: true, message: "Ya dejaste tu regalo hoy en esta isla." };
    }
    throw err;
  }

  // Dar alegría y vínculo extra a la mascota anfitriona si está viva.
  const pet = await getSimulatedActivePet(host, now);
  if (pet && pet.status === "alive") {
    const bonded = addBond(pet, 4, now);
    await db
      .update(pets)
      .set({
        happiness: Math.min(100, pet.happiness + 6),
        bond: bonded.bond,
        bondToday: bonded.bondToday,
        bondDay: bonded.bondDay,
      })
      .where(eq(pets.id, pet.id));
  }

  return {
    ok: true,
    message: visitorUserId
      ? `¡Regalo enviado! +${HOST_GIFT_COINS} monedas para ${host.name.split(" ")[0]} y +${VISITOR_GIFT_COINS} para ti.`
      : "¡Regalo enviado! Inicia sesión para que también lleve monedas.",
    hostCoinsAdded: visitorUserId ? HOST_GIFT_COINS : 0,
    visitorCoinsAdded: visitorUserId ? VISITOR_GIFT_COINS : 0,
  };
}
