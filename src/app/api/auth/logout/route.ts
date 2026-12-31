import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import {
  clearSessionCookie,
  deleteSessionByToken,
  getCurrentUser,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

const logoutSchema = z.object({ endpoint: z.string().url().max(512) });

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const body = logoutSchema.safeParse(await request.json().catch(() => null));
    try {
      // Este dispositivo deja de recibir avisos de la cuenta que se cierra.
      const user = body.success ? await getCurrentUser() : null;
      if (body.success && user) {
        await getDb()
          .delete(pushSubscriptions)
          .where(and(eq(pushSubscriptions.userId, user.id), eq(pushSubscriptions.endpoint, body.data.endpoint)));
      }
      await deleteSessionByToken(token);
    } catch (error) {
      // Sin borrar la sesión no está cerrada: mejor decirlo y que se reintente.
      console.error("[auth] Error al cerrar sesión:", error);
      return NextResponse.json({ error: "No se pudo cerrar la sesión." }, { status: 500 });
    }
  }
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
