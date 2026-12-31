import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAppUrl, getCurrentUser } from "@/lib/auth";
import { sendVisitGift } from "@/lib/visit-service";

const VISITOR_COOKIE = "tamago_visitor";

export async function POST(_req: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const user = await getCurrentUser().catch(() => null);
  const cookieStore = await cookies();
  let anon = cookieStore.get(VISITOR_COOKIE)?.value ?? null;
  let setCookie = false;
  if (!user && !anon) {
    anon = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    setCookie = true;
  }
  const visitorId = user ? `u:${user.id.slice(0, 12)}` : `g:${anon}`;
  const result = await sendVisitGift(code, visitorId, user?.id ?? null);

  const response = NextResponse.json(result, { status: result.ok ? 200 : 400 });
  if (setCookie && anon) {
    response.cookies.set(VISITOR_COOKIE, anon, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: getAppUrl().startsWith("https://"),
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}
