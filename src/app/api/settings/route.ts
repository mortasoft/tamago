import { and, eq, inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { pets, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { rowToUserPublic, VALID_SHELL_THEMES } from "@/lib/game/mapper";
import { DIFFICULTIES, type Difficulty } from "@/lib/game/pace";
import { getSimulatedActivePet } from "@/lib/pet-service";

function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("es", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const settingsSchema = z.object({
  timezone: z.string().min(1).max(64).refine(isValidTimezone).optional(),
  sleepStartHour: z.number().int().min(0).max(23).optional(),
  sleepEndHour: z.number().int().min(0).max(23).optional(),
  shellTheme: z
    .enum(VALID_SHELL_THEMES as [string, ...string[]])
    .optional(),
  soundEnabled: z.boolean().optional(),
  difficulty: z.enum(Object.keys(DIFFICULTIES) as [Difficulty, ...Difficulty[]]).optional(),
});

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ajustes inválidos." },
      { status: 400 }
    );
  }

  const db = getDb();
  const patch: Partial<typeof users.$inferInsert> = {};
  if (parsed.data.timezone !== undefined) patch.timezone = parsed.data.timezone;
  if (parsed.data.sleepStartHour !== undefined) {
    patch.sleepStartHour = parsed.data.sleepStartHour;
  }
  if (parsed.data.sleepEndHour !== undefined) {
    patch.sleepEndHour = parsed.data.sleepEndHour;
  }
  if (parsed.data.shellTheme !== undefined) {
    patch.shellTheme = parsed.data.shellTheme;
  }
  if (parsed.data.soundEnabled !== undefined) {
    patch.soundEnabled = parsed.data.soundEnabled;
  }

  if (parsed.data.difficulty !== undefined && parsed.data.difficulty !== user.difficulty) {
    // Lo vivido hasta ahora se cuenta con la dificultad que había.
    await getSimulatedActivePet(user);
    patch.difficulty = parsed.data.difficulty;
  }

  if (Object.keys(patch).length > 0) {
    await db.transaction(async (tx) => {
      await tx.update(users).set(patch).where(eq(users.id, user.id));
      // El premio de Extremo se gana seguido: cambiar de dificultad lo empieza de cero.
      if (patch.difficulty) await tx.update(pets).set({ extremeMinutes: 0 }).where(and(eq(pets.userId, user.id), inArray(pets.status, ["alive", "paused"])));
    });
  }

  const [updated] = await db
    .select()
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  return NextResponse.json({ user: rowToUserPublic(updated) });
}
