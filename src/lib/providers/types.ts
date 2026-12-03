export interface ProductQuery {
  url: string;
  store: string;
  externalId: string | null;
  /** Nome informado pelo usuário no cadastro (opcional). */
  titleHint?: string | null;
}

export interface ProductSnapshot {
  title: string;
  price: number;
  currency: string;
  imageUrl: string | null;
}

/** Qualquer fonte de preço (Amazon, outra loja, simulador) implementa esta interface. */
export interface PriceProvider {
  name: string;
  supports(query: ProductQuery): boolean;
  fetch(query: ProductQuery): Promise<ProductSnapshot>;
}

export class ProviderError extends Error {}
