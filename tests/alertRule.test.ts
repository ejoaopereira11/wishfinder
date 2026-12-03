import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluatePriceChange } from "../src/lib/alertRule.ts";

const base = { referencePrice: 100, targetPrice: null, thresholdPct: 5, targetAlreadyHit: false };

test("queda acima do limite gera alerta de queda", () => {
  const r = evaluatePriceChange({ ...base, newPrice: 94 });
  assert.equal(r.shouldAlert, true);
  assert.equal(r.reason, "drop");
  assert.equal(r.dropPct, 6);
});

test("queda exatamente no limite também alerta", () => {
  assert.equal(evaluatePriceChange({ ...base, newPrice: 95 }).shouldAlert, true);
});

test("queda pequena ou alta de preço não alerta", () => {
  assert.equal(evaluatePriceChange({ ...base, newPrice: 97 }).shouldAlert, false);
  assert.equal(evaluatePriceChange({ ...base, newPrice: 120 }).shouldAlert, false);
});

test("preço-alvo atingido alerta mesmo com queda pequena, mas só uma vez", () => {
  const hit = evaluatePriceChange({ ...base, newPrice: 98, targetPrice: 99 });
  assert.equal(hit.reason, "target");
  const again = evaluatePriceChange({ ...base, newPrice: 98, targetPrice: 99, targetAlreadyHit: true });
  assert.equal(again.shouldAlert, false);
});
