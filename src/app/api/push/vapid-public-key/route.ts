import { NextResponse } from "next/server";
import { isWebPushConfigured } from "@/lib/push";

export async function GET() {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() ?? null;
  return NextResponse.json({
    enabled: isWebPushConfigured(),
    publicKey: isWebPushConfigured() ? publicKey : null,
  });
}
