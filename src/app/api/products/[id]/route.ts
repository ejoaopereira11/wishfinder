import { NextResponse } from "next/server";
import { errorResponse, parseId } from "@/lib/http";
import { deleteProduct, updateTargetPrice } from "@/lib/products";
import { parsePriceInput } from "@/lib/format";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    await updateTargetPrice(id, parsePriceInput(body.targetPrice));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  try {
    await deleteProduct(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
