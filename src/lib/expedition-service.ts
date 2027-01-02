import crypto from "node:crypto";
import { and, eq, gte, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { albumEntries, expeditions, inventoryItems, pets, storedEggs, users, type UserRow } from "@/db/schema";
import { HOME_ISLAND, type IslandId } from "@/lib/world/island-list";
import { remember } from "./diary-service";
import { destination, formatWait, ofPlace, rollLoot, toPlace, TRIP_LIMIT, tripMinutes } from "./game/expeditions";
import { ITEMS_BY_ID } from "./game/items";
import { getEggSpeciesIdForLineage } from "./game/species";
import type { LineageId } from "./game/types";
import { getSimulatedActivePet } from "./pet-service";
import { addItem, affected, bump, GameError, residence, track, traitOf } from "./progress-service";
import { collectTreasure } from "./retention-service";

export interface Haul {
  items: Array<{ id: string; qty: number }>;
  postcard: boolean;
  egg: boolean;
}

/** Manda a una graduada de expedición. */
export async function sendTrip(user: UserRow, petId: string, island: string, now = new Date()): Promise<string> {
  const place = destination(island);
  if (!place) throw new GameError("No se puede ir de expedición a ese sitio.");
  return getDb().transaction(async (tx) => {
    // Bloquea la cuenta: dos peticiones a la vez no pueden saltarse el límite.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for("update");
    const [pet] = await tx
      .select()
      .from(pets)
      .where(and(eq(pets.id, petId), eq(pets.userId, user.id), eq(pets.status, "graduated")));
    if (!pet) throw new GameError("Esa mascota no vive en tu Santuario.");
    const out = await tx
      .select({ petId: expeditions.petId })
      .from(expeditions)
      .where(and(eq(expeditions.userId, user.id), isNull(expeditions.claimedAt)));
    if (out.some((t) => t.petId === petId)) throw new GameError(`${pet.name} ya está de expedición.`);
    if (out.length >= TRIP_LIMIT) throw new GameError("Ya hay dos de viaje. Espera a que vuelva alguna.");
    const ms = tripMinutes(place.island, traitOf(pet)) * 60_000;
    await tx.insert(expeditions).values({
      id: crypto.randomUUID(),
      userId: user.id,
      petId,
      island: place.island,
      startedAt: now,
      returnsAt: new Date(now.getTime() + ms),
    });
    return `${pet.name} se va ${toPlace(place.label)}. Vuelve en ${formatWait(ms)}.`;
  });
}

/** Recibe a una graduada que ya ha vuelto y guarda lo que trae. */
export async function welcomeBack(user: UserRow, petId: string, now = new Date()): Promise<{ message: string; haul: Haul }> {
  const { name, island, haul } = await getDb().transaction(async (tx) => {
    const open = and(eq(expeditions.userId, user.id), eq(expeditions.petId, petId), isNull(expeditions.claimedAt));
    // Bloquea el viaje: pulsar dos veces no lo cobra dos veces.
    const [trip] = await tx.select().from(expeditions).where(open).for("update");
    if (!trip) throw new GameError("No está de expedición.");
    const [pet] = await tx.select().from(pets).where(eq(pets.id, petId));
    if (trip.returnsAt > now) throw new GameError(`A ${pet.name} aún le faltan ${formatWait(trip.returnsAt.getTime() - now.getTime())}.`);
    await tx.update(expeditions).set({ claimedAt: now }).where(eq(expeditions.id, trip.id));

    const to = trip.island as IslandId;
    const loot = rollLoot(trip.id, to, { trait: traitOf(pet), level: pet.level, home: residence(pet) === to });
    const items = Object.entries(loot.materials).map(([id, qty]) => ({ id, qty }));
    if (loot.food) items.push({ id: loot.food, qty: 1 });
    for (const { id, qty } of items) await addItem(tx, user.id, id, qty);
    if (loot.postcard)
      await tx.insert(albumEntries).values({
        id: crypto.randomUUID(),
        userId: user.id,
        kind: "postal",
        petName: pet.name,
        speciesId: pet.speciesId,
        palette: pet.palette,
        island: to,
        createdAt: now,
      });
    if (loot.egg) {
      const matches = (Object.keys(HOME_ISLAND) as LineageId[]).filter((id) => HOME_ISLAND[id] === to);
      const lineage = matches.length ? matches[Math.floor(Math.random() * matches.length)] : undefined;
      await tx.insert(storedEggs).values({
        id: crypto.randomUUID(),
        userId: user.id,
        speciesId: getEggSpeciesIdForLineage(lineage ?? "random"),
        origin: "expedicion",
        createdAt: now,
      });
    }
    return { name: pet.name, island: to, haul: { items, postcard: loot.postcard, egg: loot.egg } };
  });

  await track(user, ["trip"], now);
  const active = await getSimulatedActivePet(user, now);
  if (active?.status === "alive") await remember(user, active, [["back", name]], now);
  const treasureDrop = await collectTreasure(user, island, "expedition", now);
  const extras = [
    haul.postcard && "Hay una postal en el álbum.",
    haul.egg && "¡Y ha encontrado un huevo!",
    treasureDrop?.message,
    treasureDrop?.milestoneMessage,
  ].filter(Boolean);
  return { message: [`¡${name} ha vuelto ${ofPlace(destination(island)!.label)}!`, ...extras].join(" "), haul };
}

/** Convierte materiales en un recuerdo para la casa. */
export async function craftItem(user: UserRow, itemId: string): Promise<string> {
  const item = ITEMS_BY_ID[itemId];
  if (!item?.craft) throw new GameError("Eso no se puede hacer a mano.");
  await getDb().transaction(async (tx) => {
    // Siempre en el mismo orden, para que dos peticiones no se bloqueen entre sí.
    for (const [id, qty] of Object.entries(item.craft!).sort(([a], [b]) => a.localeCompare(b))) {
      const used = await tx
        .update(inventoryItems)
        .set({ qty: sql`${inventoryItems.qty} - ${qty}` })
        .where(and(eq(inventoryItems.userId, user.id), eq(inventoryItems.itemId, id), gte(inventoryItems.qty, qty)));
      if (!affected(used)) throw new GameError("Te faltan materiales.");
    }
    await addItem(tx, user.id, itemId);
    await bump(tx, user.id, "craft", 1);
  });
  return `${item.name}: hecho. Colócalo desde la mochila, dentro de casa.`;
}
