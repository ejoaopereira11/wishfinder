// Utilitários para interpretar o link de referência do produto.

const AMAZON_HOST = /(^|\.)amazon\.[a-z.]+$/i;
const SHORT_AMAZON_HOST = /^(amzn\.to|a\.co)$/i;
const ASIN_PATTERNS = [
  /\/dp\/([A-Z0-9]{10})(?:[/?]|$)/i,
  /\/gp\/product\/([A-Z0-9]{10})(?:[/?]|$)/i,
  /\/gp\/aw\/d\/([A-Z0-9]{10})(?:[/?]|$)/i,
  /\/exec\/obidos\/asin\/([A-Z0-9]{10})(?:[/?]|$)/i,
];

export interface ParsedProductUrl {
  url: string;
  store: string;
  externalId: string | null;
}

export class InvalidUrlError extends Error {}

export function parseProductUrl(raw: string): ParsedProductUrl {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    throw new InvalidUrlError("Link inválido. Cole o endereço completo, começando com https://");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new InvalidUrlError("O link precisa começar com http:// ou https://");
  }

  const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();

  if (SHORT_AMAZON_HOST.test(host)) {
    throw new InvalidUrlError(
      "Links encurtados da Amazon (amzn.to) não são suportados. Abra o link e copie o endereço completo da página do produto.",
    );
  }

  if (AMAZON_HOST.test(host)) {
    const asin = extractAsin(parsed.pathname);
    if (!asin) {
      throw new InvalidUrlError("Não encontrei o código do produto (ASIN) nesse link da Amazon.");
    }
    // URL canônica: remove rastreadores e parâmetros de afiliado.
    return { url: `https://www.${host}/dp/${asin}`, store: "amazon", externalId: asin };
  }

  parsed.hash = "";
  return { url: parsed.toString(), store: host, externalId: null };
}

export function extractAsin(pathname: string): string | null {
  for (const pattern of ASIN_PATTERNS) {
    const match = pathname.match(pattern);
    if (match) return match[1].toUpperCase();
  }
  return null;
}
