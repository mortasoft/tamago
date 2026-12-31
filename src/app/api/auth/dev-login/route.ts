import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  createSession,
  getOrCreateDevUser,
} from "@/lib/auth";
import { rowToUserPublic } from "@/lib/game/mapper";

export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Acceso de desarrollo deshabilitado en producción." },
      { status: 403 }
    );
  }

  const user = await getOrCreateDevUser();
  const session = await createSession(user.id);
  const response = NextResponse.json({ user: rowToUserPublic(user) });
  attachSessionCookie(response, session.token, session.expiresAt);
  return response;
}
