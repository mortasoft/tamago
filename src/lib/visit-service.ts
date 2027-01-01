import { and, desc, eq, isNotNull, isNull, like, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { expeditions, islandDecor, pets, userClaims, userCounters, users, visitNotes, type UserRow } from "@/db/schema";
import { dayKey } from "@/lib/game/calendar";
import { addBond } from "@/lib/game/lifecycle";
import { getMood, type Mood } from "@/lib/game/mood";
import { isPalette, type PaletteId, type TraitId } from "@/lib/game/personality";
import { applyPlaydate, getLocalHour } from "@/lib/game/simulation";
import { getSpecies } from "@/lib/game/species";
import type { DecorDTO, PetState, ResidentDTO, Stage, VisitNoteDTO } from "@/lib/game/types";
import { noteText } from "@/lib/game/visit-notes";
import { remember } from "@/lib/diary-service";
import { getSimulatedActivePet, persistPetState } from "@/lib/pet-service";
import { affected, GameError, palette, residence, track } from "@/lib/progress-service";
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
  /** La mascota de quien visita, si puede venir. */
  guest: { name: string; speciesId: string; stage: Stage; palette: PaletteId; hat: string | null; trait: TraitId | null } | null;
  /** Por qué no viene, si tiene mascota pero hoy se queda en casa. */
  guestAway: string | null;
  playedToday: boolean;
  noteSentToday: boolean;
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

/** Dice por qué una mascota no puede ir de visita, o null si puede. */
function whyStays(pet: PetState): string | null {
  if (pet.status === "paused") return `${pet.name} está en la Guardería.`;
  if (pet.stage === "egg") return `${pet.name} aún es un huevo.`;
  if (pet.isSleeping) return `${pet.name} se ha quedado durmiendo.`;
  if (pet.isSick) return `${pet.name} está enferma y se ha quedado en casa.`;
  return null;
}

const shortName = (name: string) => name.split(" ")[0] || name;
/** Una claim por pareja y día, en la cuenta de quien visita. */
const playKey = (day: string, hostId: string) => `p:${day}:${hostId}`.slice(0, 60);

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
  visitor: UserRow | null,
  now = new Date()
): Promise<VisitIslandDTO | null> {
  const found = await findHostByCode(rawCode);
  if (!found) return null;
  const { user: host, code } = found;
  const db = getDb();
  const guest = visitor && visitor.id !== host.id ? await getSimulatedActivePet(visitor, now) : null;
  const stays = guest && guest.status !== "dead" ? whyStays(guest) : null;
  const comes = guest && guest.status !== "dead" && !stays ? guest : null;

  const pet = await getSimulatedActivePet(host, now);
  const alive = pet && pet.status !== "dead" ? pet : null;
  const isPaused = alive?.status === "paused";
  const homeIsland: IslandId = alive
    ? alive.speciesId === "egg"
      ? "pradera"
      : HOME_ISLAND[getSpecies(alive.speciesId).lineage]
    : "pradera";
  const island: IslandId = isPaused ? "guarderia" : (alive && isIsland(alive.island) ? alive.island : homeIsland);

  const [decorRows, resRows, giftsReceived, claimRows, trips, played, notes] = await Promise.all([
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
    db.select({ petId: expeditions.petId }).from(expeditions).where(and(eq(expeditions.userId, host.id), isNull(expeditions.claimedAt))),
    visitor
      ? db
          .select({ key: userClaims.key })
          .from(userClaims)
          .where(and(eq(userClaims.userId, visitor.id), eq(userClaims.key, playKey(dayKey(now, host.timezone), host.id))))
      : Promise.resolve([]),
    visitor
      ? db
          .select({ day: visitNotes.day })
          .from(visitNotes)
          .where(and(eq(visitNotes.userId, host.id), eq(visitNotes.visitorId, visitor.id), eq(visitNotes.day, dayKey(now, host.timezone))))
      : Promise.resolve([]),
  ]);

  const residents = resRows
    .filter((r) => residence(r) === island && !trips.some((t) => t.petId === r.id))
    .slice(0, 3)
    .map((r) => ({
      id: r.id,
      name: r.name,
      speciesId: r.speciesId,
      palette: palette(r.palette),
    }));

  const decor: DecorDTO[] = decorRows.map((d) => ({
    island: d.island as IslandId,
    slot: d.slot,
    itemId: d.itemId,
  }));

  return {
    code,
    hostName: shortName(host.name),
    isOwn: visitor?.id === host.id,
    giftHasCoins: visitor !== null,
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
    guest: comes && {
      name: comes.name,
      speciesId: comes.speciesId,
      stage: comes.stage,
      palette: comes.palette,
      hat: comes.hat,
      trait: comes.discoveries.includes("trait") ? comes.trait : null,
    },
    guestAway: stays,
    playedToday: played.length > 0,
    noteSentToday: notes.length > 0,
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
    await remember(host, pet, [["gift"]], now);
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

/** Las dos mascotas juegan juntas. Cuenta una vez al día por isla; después es solo por gusto. */
export async function playOnVisit(rawCode: string, visitor: UserRow, now = new Date()): Promise<string> {
  const found = await findHostByCode(rawCode);
  if (!found) throw new GameError("No encontramos esa isla.");
  const { user: host } = found;
  if (visitor.id === host.id) throw new GameError("Esta es tu propia isla.");
  const [mine, theirs] = await Promise.all([getSimulatedActivePet(visitor, now), getSimulatedActivePet(host, now)]);
  if (!mine || mine.status === "dead") throw new GameError("No tienes una mascota que pueda jugar.");
  const stays = whyStays(mine);
  if (stays) throw new GameError(stays);
  if (!theirs || theirs.status !== "alive" || whyStays(theirs)) throw new GameError("Ahora no puede jugar.");

  const first = await getDb()
    .insert(userClaims)
    .ignore()
    .values({ userId: visitor.id, key: playKey(dayKey(now, host.timezone), host.id), claimedAt: now });
  if (!affected(first)) return "";

  const fun = applyPlaydate(mine, now).pet;
  await persistPetState(fun);
  const glad = applyPlaydate(theirs, now).pet;
  // Solo lo que cambia: quien cuida la isla puede estar jugando a la vez.
  await getDb()
    .update(pets)
    .set({ happiness: glad.happiness, bond: glad.bond, bondToday: glad.bondToday, bondDay: glad.bondDay })
    .where(eq(pets.id, glad.id));
  await remember(visitor, fun, [["visit", theirs.name]], now);
  await remember(host, glad, [["visitor", mine.name]], now);
  await track(visitor, ["visit"], now);
  return `${mine.name} y ${theirs.name} lo recordarán en su diario.`;
}

/** Deja un mensaje de la lista. Uno al día por isla. */
export async function leaveNote(rawCode: string, visitor: UserRow, note: string, now = new Date()): Promise<string> {
  const found = await findHostByCode(rawCode);
  if (!found) throw new GameError("No encontramos esa isla.");
  const { user: host } = found;
  if (visitor.id === host.id) throw new GameError("Esta es tu propia isla.");
  if (!noteText(note)) throw new GameError("Ese mensaje no existe.");
  const pet = await getSimulatedActivePet(visitor, now);
  const company = pet && pet.status !== "dead" && !whyStays(pet) ? pet : null;
  const saved = await getDb()
    .insert(visitNotes)
    .ignore()
    .values({
      userId: host.id,
      visitorId: visitor.id,
      day: dayKey(now, host.timezone),
      note,
      petName: company?.name ?? null,
      speciesId: company?.speciesId ?? null,
      palette: company?.palette ?? "normal",
      createdAt: now,
    });
  if (!affected(saved)) throw new GameError("Ya dejaste un mensaje hoy.");
  return `Mensaje para ${shortName(host.name)} guardado en su buzón.`;
}

export async function getNotes(userId: string): Promise<VisitNoteDTO[]> {
  const rows = await getDb()
    .select({ note: visitNotes, from: users.name })
    .from(visitNotes)
    .innerJoin(users, eq(users.id, visitNotes.visitorId))
    .where(eq(visitNotes.userId, userId))
    .orderBy(desc(visitNotes.createdAt))
    .limit(20);
  return rows.map(({ note, from }, i) => ({
    id: `${note.day}-${i}`,
    from: shortName(from),
    petName: note.petName,
    speciesId: note.speciesId,
    palette: palette(note.palette),
    text: noteText(note.note) ?? "Saludos.",
    createdAt: note.createdAt.toISOString(),
    unread: note.seenAt === null,
  }));
}

export async function markNotesSeen(userId: string, now = new Date()) {
  await getDb().update(visitNotes).set({ seenAt: now }).where(and(eq(visitNotes.userId, userId), isNull(visitNotes.seenAt)));
}
