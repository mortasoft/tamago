import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { remember } from "@/lib/diary-service";
import { getSimulatedActivePet } from "@/lib/pet-service";
import {
  addMoment,
  countPhotos,
  GameError,
  getAlbum,
  getProgress,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
  parsePhoto,
  track,
} from "@/lib/progress-service";
import { fulfillWishIfMatches } from "@/lib/retention-service";

const photoSchema = z.object({ image: z.string().max(Math.ceil(MAX_PHOTO_BYTES * 1.4)) });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  return NextResponse.json({ entries: await getAlbum(user.id), maxPhotos: MAX_PHOTOS });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PHOTO_BYTES * 1.5)
    return NextResponse.json({ error: "La foto pesa demasiado." }, { status: 413 });
  const parsed = photoSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "La foto no se pudo leer." }, { status: 400 });

  const now = new Date();
  const pet = await getSimulatedActivePet(user, now);
  if (!pet) return NextResponse.json({ error: "No tienes una mascota a la que fotografiar." }, { status: 404 });
  try {
    const photo = parsePhoto(parsed.data.image);
    if ((await countPhotos(user.id)) >= MAX_PHOTOS)
      throw new GameError(`El álbum guarda ${MAX_PHOTOS} fotos. Borra alguna para hacer sitio.`);
    await addMoment(pet, "foto", now, photo);
    await track(user, ["photo"], now);
    await remember(user, pet, [["photo"]], now);
    const { wishMessage } = await fulfillWishIfMatches(user, pet, { kind: "photo" }, now);
    return NextResponse.json({
      message: ["Foto guardada en el álbum.", wishMessage].filter(Boolean).join(" "),
      progress: await getProgress(user, now),
    });
  } catch (error) {
    if (!(error instanceof GameError)) throw error;
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
