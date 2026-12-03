import { ProviderError, type PriceProvider, type ProductQuery, type ProductSnapshot } from "./types.ts";

/**
 * Adaptador para a Amazon Creators API (substituta da PA-API 5, descontinuada em 2026).
 *
 * A Creators API exige conta aprovada no Programa de Associados da Amazon e usa
 * credenciais OAuth 2.0 geradas no Associates Central. Quando você tiver as chaves:
 *   1. Siga o guia oficial: https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction
 *   2. Implemente `getAccessToken()` (OAuth 2.0 client credentials) e `getItem()` (GetItems pelo ASIN,
 *      pedindo título, imagem e preço do OffersV2).
 *   3. Mapeie a resposta para ProductSnapshot abaixo.
 * O restante do app (cadastro, histórico, alertas) não precisa mudar.
 */
export function createAmazonCreatorsProvider(env: NodeJS.ProcessEnv = process.env): PriceProvider {
  const config = {
    clientId: env.AMAZON_CREATORS_CLIENT_ID,
    clientSecret: env.AMAZON_CREATORS_CLIENT_SECRET,
    partnerTag: env.AMAZON_PARTNER_TAG,
    marketplace: env.AMAZON_MARKETPLACE ?? "www.amazon.com.br",
  };

  return {
    name: "amazon",
    supports: (query) => query.store === "amazon" && Boolean(query.externalId),
    async fetch(query: ProductQuery): Promise<ProductSnapshot> {
      if (!config.clientId || !config.clientSecret || !config.partnerTag) {
        throw new ProviderError(
          "Credenciais da Amazon Creators API não configuradas. Use PRICE_PROVIDER=mock até a conta de Associado ser aprovada.",
        );
      }
      // TODO: chamar GetItems da Creators API para query.externalId (ASIN) no config.marketplace.
      throw new ProviderError(
        `Integração com a Creators API ainda não implementada (ASIN ${query.externalId}). Veja os comentários em amazonCreators.ts.`,
      );
    },
  };
}
