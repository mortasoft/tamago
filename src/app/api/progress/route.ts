import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { writeDiary } from "@/lib/diary-service";
import { craftItem, sendTrip, welcomeBack, type Haul } from "@/lib/expedition-service";
import { petStateToDTO } from "@/lib/game/mapper";
import { getSimulatedActivePet } from "@/lib/pet-service";
import { buyItem, claimReward, GameError, getProgress, placeDecor } from "@/lib/progress-service";

const opSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("buy"), itemId: z.string().max(40) }),
  z.object({
    op: z.literal("claim"),
    kind: z.enum(["mission", "bonus", "achievement", "event"]),
    id: z.string().max(40).default(""),
  }),
  z.object({
    op: z.literal("place"),
    island: z.string().max(20),
    slot: z.number().int(),
    itemId: z.string().max(40).nullable(),
  }),
  z.object({ op: z.literal("trip"), petId: z.string().max(36), island: z.string().max(20) }),
  z.object({ op: z.literal("welcome"), petId: z.string().max(36) }),
  z.object({ op: z.literal("craft"), itemId: z.string().max(40) }),
]);

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const now = new Date();
  await writeDiary(user, await getSimulatedActivePet(user, now), now);
  return NextResponse.json({ progress: await getProgress(user, now) });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const parsed = opSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Petición inválida." }, { status: 400 });

  const now = new Date();
  const data = parsed.data;
  try {
    let message = "";
    let haul: Haul | undefined;
    if (data.op === "buy") message = await buyItem(user, data.itemId, now);
    else if (data.op === "claim") message = await claimReward(user, data.kind, data.id, now);
    else if (data.op === "trip") message = await sendTrip(user, data.petId, data.island, now);
    else if (data.op === "welcome") ({ message, haul } = await welcomeBack(user, data.petId, now));
    else if (data.op === "craft") message = await craftItem(user, data.itemId);
    else await placeDecor(user, data.island, data.slot, data.itemId);
    const pet = data.op === "claim" ? await getSimulatedActivePet(user, now) : null;
    return NextResponse.json({
      message,
      haul,
      progress: await getProgress(user, now),
      ...(pet ? { pet: petStateToDTO(pet, now) } : null),
    });
  } catch (error) {
    if (!(error instanceof GameError)) throw error;
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
