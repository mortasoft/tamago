import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { petStateToDTO } from "@/lib/game/mapper";
import { GameError, getProgress, resolveChallengerDuel } from "@/lib/progress-service";

const schema = z.object({
  won: z.boolean(),
  styleBonus: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const now = new Date();
  try {
    const result = await resolveChallengerDuel(
      user,
      parsed.data.won,
      Boolean(parsed.data.styleBonus),
      now
    );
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
