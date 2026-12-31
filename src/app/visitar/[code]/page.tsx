import { cookies } from "next/headers";
import Link from "next/link";
import { VisitIslandView } from "@/components/VisitIslandView";
import { getCurrentUser } from "@/lib/auth";
import { getVisitIsland } from "@/lib/visit-service";

export const dynamic = "force-dynamic";

export default async function VisitPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getCurrentUser().catch(() => null);
  const cookieStore = await cookies();
  const anon = cookieStore.get("tamago_visitor")?.value ?? null;
  const visitorId = user ? `u:${user.id.slice(0, 12)}` : anon ? `g:${anon}` : null;

  const visit = await getVisitIsland(code, visitorId, user?.id ?? null);
  if (!visit) {
    return (
      <main className="min-h-dvh grid place-items-center p-6 bg-gradient-to-b from-[#6cc3ff] to-[#e6f6d8] text-[#1f2438]">
        <div className="w-full max-w-sm rounded-3xl bg-white/95 p-6 text-center shadow-xl space-y-3">
          <h1 className="font-display text-2xl">Isla no encontrada</h1>
          <p className="text-sm font-semibold opacity-80">
            El enlace o código de visita no coincide con ninguna isla de Tamago.
          </p>
          <Link href="/" className="cta inline-flex items-center justify-center">
            Ir a mi isla
          </Link>
        </div>
      </main>
    );
  }

  return <VisitIslandView initial={visit} />;
}
