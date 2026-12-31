import { NextResponse } from "next/server";
import { getAppUrl, getCurrentUser } from "@/lib/auth";
import { createVisitCode } from "@/lib/visit-code";
import { getVisitGiftsReceived } from "@/lib/visit-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const code = createVisitCode(user.id);
  const giftsReceived = await getVisitGiftsReceived(user.id);
  return NextResponse.json({
    code,
    url: `${getAppUrl()}/visitar/${code}`,
    hostName: user.name,
    giftsReceived,
  });
}
