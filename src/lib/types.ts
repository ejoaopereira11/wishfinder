export type AlertReason = "drop" | "target";

export interface Product {
  id: number;
  url: string;
  store: string;
  externalId: string | null;
  title: string;
  imageUrl: string | null;
  currency: string;
  initialPrice: number;
  currentPrice: number;
  lowestPrice: number;
  targetPrice: number | null;
  lastCheckedAt: string;
  lastError: string | null;
  createdAt: string;
  history: PricePoint[];
}

export interface PricePoint {
  price: number;
  checkedAt: string;
}

export interface Alert {
  id: number;
  productId: number;
  productTitle: string;
  productUrl: string;
  reason: AlertReason;
  referencePrice: number;
  newPrice: number;
  dropPct: number;
  readAt: string | null;
  createdAt: string;
}
