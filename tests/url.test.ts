import { test } from "node:test";
import assert from "node:assert/strict";
import { parseProductUrl, InvalidUrlError } from "../src/lib/url.ts";

test("normaliza link da Amazon para /dp/ASIN sem rastreadores", () => {
  const r = parseProductUrl(
    "https://www.amazon.com.br/Fone-Bluetooth/dp/B0ABCDEF12/ref=sr_1_3?keywords=fone&tag=afiliado-20",
  );
  assert.deepEqual(r, { url: "https://www.amazon.com.br/dp/B0ABCDEF12", store: "amazon", externalId: "B0ABCDEF12" });
});

test("aceita formato /gp/product/", () => {
  assert.equal(parseProductUrl("https://amazon.com/gp/product/b0abcdef12?th=1").externalId, "B0ABCDEF12");
});

test("rejeita link encurtado e link sem ASIN", () => {
  assert.throws(() => parseProductUrl("https://amzn.to/3xyz"), InvalidUrlError);
  assert.throws(() => parseProductUrl("https://www.amazon.com.br/s?k=fone"), InvalidUrlError);
});

test("rejeita texto que não é URL", () => {
  assert.throws(() => parseProductUrl("fone bluetooth"), InvalidUrlError);
});

test("outras lojas mantêm a URL e usam o domínio como loja", () => {
  const r = parseProductUrl("https://www.kabum.com.br/produto/123#reviews");
  assert.equal(r.store, "kabum.com.br");
  assert.equal(r.url, "https://www.kabum.com.br/produto/123");
});
