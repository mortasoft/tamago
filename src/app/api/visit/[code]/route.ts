import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getVisitIsland } from "@/lib/visit-service";

export async function GET(_req: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const user = await getCurrentUser().catch(() => null);
  const cookieStore = await cookies();
  const anon = cookieStore.get("tamago_visitor")?.value ?? null;
  const visitorId = user ? `u:${user.id.slice(0, 12)}` : anon ? `g:${anon}` : null;

  const visit = await getVisitIsland(code, visitorId, user?.id ?? null);
  if (!visit) {
    return NextResponse.json({ error: "Isla no encontrada." }, { status: 404 });
  }
  return NextResponse.json(visit);
}
