import type { AlertReason } from "./types.ts";

export interface PriceChangeInput {
  /** Preço de referência: o do último alerta enviado ou, se não houver, o do cadastro. */
  referencePrice: number;
  newPrice: number;
  targetPrice: number | null;
  /** Queda mínima, em %, para disparar um alerta. */
  thresholdPct: number;
  /** Já existe alerta de "preço-alvo atingido" para este produto? */
  targetAlreadyHit: boolean;
}

export interface PriceChangeResult {
  shouldAlert: boolean;
  reason: AlertReason | null;
  dropPct: number;
}

/**
 * Decide se uma nova leitura de preço gera alerta.
 * - "target": o preço chegou ao valor-alvo definido pelo usuário (avisa uma vez).
 * - "drop": caiu pelo menos thresholdPct% em relação à referência.
 * Como a referência passa a ser o preço do último alerta, o usuário só é avisado
 * de novo se o preço continuar caindo, e não a cada checagem.
 */
export function evaluatePriceChange(input: PriceChangeInput): PriceChangeResult {
  const { referencePrice, newPrice, targetPrice, thresholdPct, targetAlreadyHit } = input;
  const dropPct =
    referencePrice > 0 ? round2(((referencePrice - newPrice) / referencePrice) * 100) : 0;

  if (targetPrice !== null && newPrice <= targetPrice && !targetAlreadyHit) {
    return { shouldAlert: true, reason: "target", dropPct };
  }
  if (dropPct >= thresholdPct) {
    return { shouldAlert: true, reason: "drop", dropPct };
  }
  return { shouldAlert: false, reason: null, dropPct };
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
