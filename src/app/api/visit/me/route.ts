import { NextResponse } from "next/server";
import { getAppUrl, getCurrentUser } from "@/lib/auth";
import { createVisitCode } from "@/lib/visit-code";
import { getNotes, getVisitGiftsReceived, markNotesSeen } from "@/lib/visit-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const code = createVisitCode(user.id);
  const giftsReceived = await getVisitGiftsReceived(user.id);
  return NextResponse.json({
    code,
    url: `${getAppUrl()}/visitar/${code}`,
    hostName: user.name,
    giftsReceived,
    notes: await getNotes(user.id),
  });
}

/** Marca como leídos los mensajes del buzón. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  await markNotesSeen(user.id);
  return NextResponse.json({ ok: true });
}
