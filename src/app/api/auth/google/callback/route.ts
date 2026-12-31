import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  createSession,
  getAppUrl,
  OAUTH_STATE_COOKIE_NAME,
  upsertGoogleUser,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const appUrl = getAppUrl();
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${appUrl}/?error=oauth_state`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/?error=google_not_configured`);
  }

  const redirectUri = `${appUrl}/api/auth/google/callback`;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      console.error("[oauth] Error al obtener token:", await tokenRes.text());
      return NextResponse.redirect(`${appUrl}/?error=oauth_token`);
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return NextResponse.redirect(`${appUrl}/?error=oauth_token`);
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }
    );

    if (!profileRes.ok) {
      console.error("[oauth] Error al leer perfil:", await profileRes.text());
      return NextResponse.redirect(`${appUrl}/?error=oauth_profile`);
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!profile.sub || !profile.email) {
      return NextResponse.redirect(`${appUrl}/?error=oauth_profile`);
    }

    const user = await upsertGoogleUser({
      googleId: profile.sub,
      email: profile.email.toLowerCase(),
      name: (profile.name ?? profile.email.split("@")[0]).slice(0, 120),
      avatarUrl: profile.picture ?? null,
    });

    const session = await createSession(user.id);
    const response = NextResponse.redirect(`${appUrl}/`);
    attachSessionCookie(response, session.token, session.expiresAt);
    response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("[oauth] Error inesperado:", error);
    return NextResponse.redirect(`${appUrl}/?error=oauth_error`);
  }
}
