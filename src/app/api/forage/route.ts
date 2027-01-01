import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { petStateToDTO } from "@/lib/game/mapper";
import { GameError, collectWeatherForage, getProgress } from "@/lib/progress-service";

const schema = z.object({
  kind: z.enum(["mushroom", "star"]),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Objeto inválido." }, { status: 400 });
  }

  const now = new Date();
  try {
    const result = await collectWeatherForage(user, parsed.data.kind, now);
    return NextResponse.json({
      ok: true,
      ...result,
      pet: result.pet ? petStateToDTO(result.pet, now) : null,
      progress: await getProgress(user, now),
    });
  } catch (error) {
    if (error instanceof GameError) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }
    throw error;
  }
}
