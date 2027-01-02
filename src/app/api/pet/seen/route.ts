import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSimulatedActivePet, markSeen } from "@/lib/pet-service";

/** El jugador la está viendo ahora. Con `ack`, además, ya ha leído lo que pasó mientras no estaba. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const now = new Date();
  const pet = await getSimulatedActivePet(user, now);
  return NextResponse.json({ ok: pet ? await markSeen(user, pet, body?.ack === true, now) : false });
}
