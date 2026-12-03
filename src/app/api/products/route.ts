import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/http";
import { listProducts, registerProduct } from "@/lib/products";
import { parsePriceInput } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ products: await listProducts() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    if (typeof body.url !== "string" || body.url.trim() === "") {
      return NextResponse.json({ error: "Informe o link do produto." }, { status: 400 });
    }
    const product = await registerProduct({
      url: body.url,
      title: typeof body.title === "string" ? body.title : null,
      targetPrice: parsePriceInput(body.targetPrice),
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
