import { test } from "node:test";
import assert from "node:assert/strict";
import { createMockProvider } from "../src/lib/providers/mock.ts";

const query = { url: "https://www.amazon.com.br/dp/B0ABCDEF12", store: "amazon", externalId: "B0ABCDEF12" };

test("mesmo produto e mesmo instante geram o mesmo preço", async () => {
  const provider = createMockProvider({ now: () => 1_700_000_000_000 });
  const a = await provider.fetch(query);
  const b = await provider.fetch(query);
  assert.equal(a.price, b.price);
  assert.ok(a.price > 0);
});

test("o preço varia com o tempo e usa o nome informado", async () => {
  let t = 1_700_000_000_000;
  const provider = createMockProvider({ stepMinutes: 1, now: () => t });
  const prices = new Set<number>();
  for (let i = 0; i < 12; i++) {
    prices.add((await provider.fetch(query)).price);
    t += 60_000;
  }
  assert.ok(prices.size > 1);
  assert.equal((await provider.fetch({ ...query, titleHint: "Fone" })).title, "Fone");
});
