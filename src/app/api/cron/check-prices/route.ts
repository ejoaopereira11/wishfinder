import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { checkAllProducts } from "@/lib/products";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Chamado pelo Cron da Vercel (ver vercel.json). A Vercel envia
 * "Authorization: Bearer <CRON_SECRET>". Localmente, chame com o mesmo header.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  try {
    return NextResponse.json(await checkAllProducts());
  } catch (error) {
    return errorResponse(error);
  }
}
