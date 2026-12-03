import { createAmazonCreatorsProvider } from "./amazonCreators.ts";
import { createMockProvider } from "./mock.ts";
import { ProviderError, type PriceProvider, type ProductQuery, type ProductSnapshot } from "./types.ts";

export { ProviderError } from "./types.ts";
export type { ProductQuery, ProductSnapshot } from "./types.ts";

function activeProviders(): PriceProvider[] {
  const mode = (process.env.PRICE_PROVIDER ?? "mock").toLowerCase();
  if (mode === "amazon") return [createAmazonCreatorsProvider()];
  return [createMockProvider({ stepMinutes: Number(process.env.MOCK_PRICE_STEP_MINUTES ?? 1) })];
}

export async function fetchProductSnapshot(query: ProductQuery): Promise<ProductSnapshot> {
  const provider = activeProviders().find((p) => p.supports(query));
  if (!provider) {
    throw new ProviderError(
      `Ainda não há fonte de preço para a loja "${query.store}". No momento, só links da Amazon são suportados.`,
    );
  }
  return provider.fetch(query);
}
