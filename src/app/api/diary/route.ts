import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiary, markDiaryRead } from "@/lib/diary-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  return NextResponse.json({ entries: await getDiary(user.id) });
}

/** Marca el diario como leído. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  await markDiaryRead(user.id);
  return NextResponse.json({ ok: true });
}
