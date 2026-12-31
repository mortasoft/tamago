import crypto from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { sessions, users, type UserRow } from "@/db/schema";

export const SESSION_COOKIE_NAME = "tamago_session";
export const OAUTH_STATE_COOKIE_NAME = "tamago_oauth_state";
const SESSION_TTL_DAYS = 30;

export function getAppUrl(): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

function isSecureCookie(): boolean {
  return getAppUrl().startsWith("https://");
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<{
  token: string;
  expiresAt: Date;
}> {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const id = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);

  await db.insert(sessions).values({
    id,
    userId,
    expiresAt,
  });

  return { token, expiresAt };
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureCookie(),
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureCookie(),
    maxAge: 0,
  });
}

export async function deleteSessionByToken(token: string): Promise<void> {
  const db = getDb();
  const id = hashToken(token);
  await db.delete(sessions).where(eq(sessions.id, id));
}

export async function getCurrentUser(): Promise<UserRow | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const db = getDb();
    const id = hashToken(token);
    const now = new Date();

    const rows = await db
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.id, id), gt(sessions.expiresAt, now)))
      .limit(1);

    return rows[0]?.user ?? null;
  } catch (error) {
    console.error("[auth] Error obteniendo usuario actual:", error);
    return null;
  }
}

export async function upsertGoogleUser(profile: {
  googleId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}): Promise<UserRow> {
  const db = getDb();

  const byGoogle = await db
    .select()
    .from(users)
    .where(eq(users.googleId, profile.googleId))
    .limit(1);

  if (byGoogle[0]) {
    await db
      .update(users)
      .set({
        name: profile.name,
        avatarUrl: profile.avatarUrl,
        email: profile.email,
      })
      .where(eq(users.id, byGoogle[0].id));
    const [updated] = await db
      .select()
      .from(users)
      .where(eq(users.id, byGoogle[0].id))
      .limit(1);
    return updated;
  }

  const byEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, profile.email))
    .limit(1);

  if (byEmail[0]) {
    await db
      .update(users)
      .set({
        googleId: profile.googleId,
        name: profile.name,
        avatarUrl: profile.avatarUrl,
      })
      .where(eq(users.id, byEmail[0].id));
    const [updated] = await db
      .select()
      .from(users)
      .where(eq(users.id, byEmail[0].id))
      .limit(1);
    return updated;
  }

  const id = crypto.randomUUID();
  await db.insert(users).values({
    id,
    googleId: profile.googleId,
    email: profile.email,
    name: profile.name,
    avatarUrl: profile.avatarUrl,
  });

  const [created] = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return created;
}

export async function getOrCreateDevUser(): Promise<UserRow> {
  const db = getDb();
  const email = "dev@tamago.local";
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const id = crypto.randomUUID();
  await db.insert(users).values({
    id,
    email,
    name: "Jugador Dev",
    avatarUrl: null,
  });

  const [created] = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return created;
}
