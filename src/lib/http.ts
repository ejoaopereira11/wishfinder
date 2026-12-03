import { NextResponse } from "next/server";
import { InvalidUrlError } from "@/lib/url";
import { ProviderError } from "@/lib/providers";
import { DuplicateProductError, NotFoundError } from "@/lib/products";

/** Converte erros conhecidos em respostas HTTP com mensagem para o usuário. */
export function errorResponse(error: unknown): NextResponse {
  if (error instanceof InvalidUrlError) return json(400, error.message);
  if (error instanceof DuplicateProductError) return json(409, error.message);
  if (error instanceof NotFoundError) return json(404, error.message);
  if (error instanceof ProviderError) return json(502, error.message);
  console.error(error);
  return json(500, "Erro inesperado. Veja o log do servidor.");
}

function json(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

export function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
