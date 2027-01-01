import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { GameError } from "@/lib/progress-service";
import { leaveNote } from "@/lib/visit-service";

const noteSchema = z.object({ note: z.string().max(20) });

export async function POST(request: NextRequest, context: { params: Promise<{ code: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión para dejar un mensaje." }, { status: 401 });
  const parsed = noteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Petición inválida." }, { status: 400 });
  try {
    return NextResponse.json({ ok: true, message: await leaveNote((await context.params).code, user, parsed.data.note) });
  } catch (error) {
    if (!(error instanceof GameError)) throw error;
    return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  }
}
