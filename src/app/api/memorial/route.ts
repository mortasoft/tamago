import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { pets } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { rowToMemorial } from "@/lib/pet-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(pets)
    .where(and(eq(pets.userId, user.id), eq(pets.status, "dead")))
    .orderBy(desc(pets.diedAt))
    .limit(50);

  const entries = rows.flatMap((row) => (row.diedAt ? [rowToMemorial(row, row.diedAt)] : []));

  return NextResponse.json({ entries });
}
