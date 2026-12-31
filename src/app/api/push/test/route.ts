import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { isWebPushConfigured, sendWebPushNotification } from "@/lib/push";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      { error: "Los avisos aún no están disponibles." },
      { status: 503 }
    );
  }

  const db = getDb();
  const subs = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, user.id));

  if (subs.length === 0) {
    return NextResponse.json(
      { error: "No tienes avisos activos. Actívalos primero." },
      { status: 400 }
    );
  }

  let sent = 0;
  for (const sub of subs) {
    const res = await sendWebPushNotification(sub, {
      title: "Tamago",
      body: "¡Las notificaciones push funcionan correctamente!",
      url: "/",
      tag: "tamago-test",
    });
    if (res.ok) sent += 1;
    if (res.expired) {
      await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
    }
  }

  if (sent === 0) {
    return NextResponse.json(
      { error: "No se pudo entregar el aviso. Desactívalos y vuelve a activarlos." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, sent });
}
