import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { GameError } from "@/lib/progress-service";
import { playOnVisit } from "@/lib/visit-service";

export async function POST(_req: Request, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión para que tu mascota venga contigo." }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, message: await playOnVisit((await context.params).code, user) });
  } catch (error) {
    if (!(error instanceof GameError)) throw error;
    return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  }
}
