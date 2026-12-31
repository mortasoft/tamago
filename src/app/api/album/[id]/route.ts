import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { albumEntries } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { id } = await params;
  const [row] = await getDb()
    .select({ type: albumEntries.imageType, image: albumEntries.image })
    .from(albumEntries)
    .where(and(eq(albumEntries.id, id), eq(albumEntries.userId, user.id)));
  if (!row?.image || !row.type) return NextResponse.json({ error: "Foto no encontrada." }, { status: 404 });
  return new NextResponse(new Uint8Array(row.image), {
    headers: {
      "Content-Type": row.type,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}

/** Solo se borran fotos: los momentos de la vida de cada mascota se conservan. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { id } = await params;
  await getDb()
    .delete(albumEntries)
    .where(and(eq(albumEntries.id, id), eq(albumEntries.userId, user.id), eq(albumEntries.kind, "foto")));
  return NextResponse.json({ ok: true });
}
