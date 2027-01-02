import crypto from "node:crypto";
import { and, desc, eq, gt, inArray, isNull, lte } from "drizzle-orm";
import { getDb } from "@/db";
import {
  expeditions,
  pets,
  pushAlertLogs,
  pushSubscriptions,
  users,
} from "@/db/schema";
import { rowToPetState, rowToUserSettings } from "@/lib/game/mapper";
import { evaluatePushAlerts, simulatePet } from "@/lib/game/simulation";
import type { AlertType } from "@/lib/game/types";
import { destination, ofPlace } from "@/lib/game/expeditions";
import { persistPetState } from "@/lib/pet-service";
import {
  ensureWebPushConfigured,
  sendWebPushNotification,
} from "@/lib/push";

const HOUR_MS = 60 * 60 * 1000;
const COOLDOWN_MS = 2 * HOUR_MS;
/** Avisos sin prisa: con uno de vez en cuando basta. */
const SLOW_COOLDOWN_MS: Partial<Record<AlertType, number>> = {
  nest_egg: 12 * HOUR_MS,
  graduation_ready: 72 * HOUR_MS,
};
const INTERVAL_MS = Number.parseInt(
  process.env.PUSH_WORKER_INTERVAL_MS ?? "300000",
  10
);

const ALERT_COPY: Record<AlertType, (name: string) => { title: string; body: string }> = {
  hunger: (name) => ({
    title: `${name} tiene mucha hambre`,
    body: "Su saciedad está por debajo del 25%. ¡Dale de comer pronto!",
  }),
  poop: (name) => ({
    title: `Hora de limpiar a ${name}`,
    body: "Se han acumulado varias cacas. Límpialas para evitar enfermedades.",
  }),
  sick: (name) => ({
    title: `¡${name} se enfermó!`,
    body: "Necesita medicina urgente para recuperar su salud.",
  }),
  danger: (name) => ({
    title: `¡${name} está en peligro!`,
    body: "Le queda muy poca salud y puede morir. Entra a curarla y a darle de comer.",
  }),
  egg_ready: (name) => ({
    title: `¡El huevo ${name} está listo!`,
    body: "Ya se está agrietando. Entra a Tamago para eclosionarlo.",
  }),
  evolution_ready: (name) => ({
    title: `¡${name} puede evolucionar!`,
    body: "Entra ahora para descubrir su nueva forma.",
  }),
  nest_egg: (name) => ({
    title: `¡${name} ha puesto un huevo!`,
    body: "Recógelo del nido para guardarlo en tu mochila.",
  }),
  graduation_ready: (name) => ({
    title: `${name} ya puede graduarse`,
    body: "No hay prisa: cuando quieras, puede mudarse al Santuario.",
  }),
};

/** Envía un aviso a todos los dispositivos de un jugador. Devuelve a cuántos llegó. */
async function notify(subs: Array<typeof pushSubscriptions.$inferSelect>, payload: { title: string; body: string; tag: string }) {
  let sent = 0;
  for (const sub of subs) {
    const res = await sendWebPushNotification(sub, { ...payload, url: "/" });
    if (res.ok) sent += 1;
    else if (res.expired) await getDb().delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
  }
  return sent;
}

/** Avisa una sola vez de cada graduada que ha vuelto de su expedición. */
async function announceReturns(userId: string, subs: Array<typeof pushSubscriptions.$inferSelect>, now: Date) {
  const db = getDb();
  const back = await db
    .select({ id: expeditions.id, island: expeditions.island, name: pets.name })
    .from(expeditions)
    .innerJoin(pets, eq(pets.id, expeditions.petId))
    .where(and(eq(expeditions.userId, userId), isNull(expeditions.claimedAt), isNull(expeditions.notifiedAt), lte(expeditions.returnsAt, now)));
  let sent = 0;
  for (const trip of back) {
    const place = destination(trip.island);
    const delivered = await notify(subs, {
      title: `¡${trip.name} ha vuelto!`,
      body: `Regresa ${place ? ofPlace(place.label) : "de su expedición"} con la mochila llena. Ve al Santuario a recibirla.`,
      tag: `tamago-trip-${trip.id}`,
    });
    if (delivered) await db.update(expeditions).set({ notifiedAt: now }).where(eq(expeditions.id, trip.id));
    sent += delivered;
  }
  return sent;
}

async function runOnce(): Promise<void> {
  const pushReady = ensureWebPushConfigured();
  const db = getDb();
  const now = new Date();

  const subs = await db.select().from(pushSubscriptions);
  if (subs.length === 0) {
    console.log("[push-worker] Sin suscripciones activas.");
    return;
  }

  const userIds = Array.from(new Set(subs.map((s) => s.userId)));
  const userRows = await db
    .select()
    .from(users)
    .where(inArray(users.id, userIds));
  const userMap = new Map(userRows.map((u) => [u.id, u]));

  const subsByUser = new Map<string, typeof subs>();
  for (const s of subs) {
    const list = subsByUser.get(s.userId) ?? [];
    list.push(s);
    subsByUser.set(s.userId, list);
  }

  let sentCount = 0;
  let simulatedCount = 0;

  for (const userId of userIds) {
    const user = userMap.get(userId);
    if (!user) continue;
    const userSubs = subsByUser.get(userId) ?? [];
    if (pushReady) sentCount += await announceReturns(userId, userSubs, now);

    const activePets = await db
      .select()
      .from(pets)
      .where(and(eq(pets.userId, userId), eq(pets.status, "alive")))
      .orderBy(desc(pets.bornAt))
      .limit(1);

    const row = activePets[0];
    if (!row) continue;

    const original = rowToPetState(row);
    const simulated = simulatePet(original, rowToUserSettings(user), now);
    simulatedCount += 1;

    if (simulated.lastSimulatedAt.getTime() !== original.lastSimulatedAt.getTime()) {
      await persistPetState(simulated);
    }

    if (!pushReady) continue;

    const alerts = evaluatePushAlerts(simulated);
    if (alerts.length === 0) continue;

    for (const alertType of alerts) {
      const cooldownSince = new Date(now.getTime() - (SLOW_COOLDOWN_MS[alertType] ?? COOLDOWN_MS));
      const recent = await db
        .select({ id: pushAlertLogs.id })
        .from(pushAlertLogs)
        .where(
          and(
            eq(pushAlertLogs.petId, simulated.id),
            eq(pushAlertLogs.alertType, alertType),
            gt(pushAlertLogs.sentAt, cooldownSince)
          )
        )
        .limit(1);

      if (recent[0]) continue;

      const copy = ALERT_COPY[alertType](simulated.name);
      const delivered = await notify(userSubs, { ...copy, tag: `tamago-${simulated.id}-${alertType}` });
      sentCount += delivered;

      if (delivered) {
        await db.insert(pushAlertLogs).values({
          id: crypto.randomUUID(),
          userId,
          petId: simulated.id,
          alertType,
          sentAt: now,
        });
      }
    }
  }

  console.log(
    `[push-worker] Revisión completa: ${simulatedCount} mascotas evaluadas, ${sentCount} notificaciones enviadas.`
  );
}

async function main() {
  const once = process.argv.includes("--once");

  if (!ensureWebPushConfigured()) {
    console.warn(
      "[push-worker] Aviso: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT no configuradas. El worker simulará mascotas pero no enviará push hasta configurarlas."
    );
  }

  await runOnce().catch((error) => {
    console.error("[push-worker] Error en pasada inicial:", error);
    if (once) process.exit(1);
  });

  if (once) {
    process.exit(0);
  }

  const safeInterval = Number.isFinite(INTERVAL_MS) && INTERVAL_MS >= 10_000
    ? INTERVAL_MS
    : 300_000;

  console.log(`[push-worker] Programado cada ${Math.round(safeInterval / 1000)}s.`);
  setInterval(() => {
    void runOnce().catch((error) => {
      console.error("[push-worker] Error en revisión:", error);
    });
  }, safeInterval);
}

main();
