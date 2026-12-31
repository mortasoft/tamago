import { NextResponse } from "next/server";
import { pingDatabase } from "@/db";

export async function GET() {
  try {
    await pingDatabase();
    return NextResponse.json({ ok: true, db: "connected" });
  } catch (error) {
    console.error("[health] Error conectando a MariaDB:", error);
    return NextResponse.json(
      { ok: false, db: "disconnected" },
      { status: 503 }
    );
  }
}
