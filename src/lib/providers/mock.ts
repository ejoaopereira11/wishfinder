import type { PriceProvider, ProductQuery, ProductSnapshot } from "./types.ts";

/**
 * Provedor simulado para desenvolver e demonstrar o app sem credenciais.
 * Gera um preço-base estável por produto e o faz oscilar ao longo do tempo,
 * com uma leve tendência de queda, para que os alertas apareçam nos testes.
 */
export function createMockProvider(options: { stepMinutes?: number; now?: () => number } = {}): PriceProvider {
  const stepMs = Math.max(1, options.stepMinutes ?? 1) * 60_000;
  const now = options.now ?? Date.now;

  return {
    name: "mock",
    supports: () => true,
    async fetch(query: ProductQuery): Promise<ProductSnapshot> {
      const key = query.externalId ?? query.url;
      const seed = hash(key);
      const base = 80 + (seed % 2900); // entre R$ 80 e R$ 2.980
      const step = Math.floor(now() / stepMs);
      const wave = Math.sin(step / 2 + (seed % 360)) * 0.08;
      const trend = -0.015 * (step % 12); // ciclos de queda gradual
      const price = Math.max(1, Math.round(base * (1 + wave + trend) * 100) / 100);

      return {
        title: query.titleHint?.trim() || `Produto de teste ${query.externalId ?? `#${seed % 10000}`}`,
        price,
        currency: "BRL",
        imageUrl: null,
      };
    },
  };
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
