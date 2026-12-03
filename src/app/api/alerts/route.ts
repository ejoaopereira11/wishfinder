import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { listAlerts, markAllAlertsRead } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ alerts: await listAlerts() });
  } catch (error) {
    return errorResponse(error);
  }
}

/** Marca todos os alertas como lidos. */
export async function PATCH() {
  try {
    await markAllAlertsRead();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
