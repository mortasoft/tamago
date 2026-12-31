import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAppUrl, OAUTH_STATE_COOKIE_NAME } from "@/lib/auth";

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return NextResponse.redirect(`${getAppUrl()}/?error=google_not_configured`);
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const redirectUri = `${getAppUrl()}/api/auth/google/callback`;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });

  const response = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: getAppUrl().startsWith("https://"),
    maxAge: 600,
  });

  return response;
}
