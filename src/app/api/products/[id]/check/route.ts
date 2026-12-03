import { NextResponse } from "next/server";
import { errorResponse, parseId } from "@/lib/http";
import { checkProduct, notify } from "@/lib/products";

type Context = { params: Promise<{ id: string }> };

/** Checagem manual de preço (botão "Checar agora"). */
export async function POST(_request: Request, { params }: Context) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  try {
    const result = await checkProduct(id);
    if (result.alert) await notify([result.alert]);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 502 });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
