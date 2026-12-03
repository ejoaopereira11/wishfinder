import { db } from "@/lib/db";
import { evaluatePriceChange } from "@/lib/alertRule";
import { fetchProductSnapshot } from "@/lib/providers";
import { parseProductUrl } from "@/lib/url";
import { sendAlertEmail, type AlertNotification } from "@/lib/notify";
import type { Alert, PricePoint, Product } from "@/lib/types";

type Row = Record<string, unknown>;

const HISTORY_POINTS = 30;

export class DuplicateProductError extends Error {}
export class NotFoundError extends Error {}

function alertThreshold(): number {
  const value = Number(process.env.ALERT_DROP_PERCENT ?? 5);
  return Number.isFinite(value) && value > 0 ? value : 5;
}

const num = (v: unknown) => Number(v);
const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

function toProduct(row: Row, history: PricePoint[] = []): Product {
  return {
    id: num(row.id),
    url: String(row.url),
    store: String(row.store),
    externalId: (row.external_id as string | null) ?? null,
    title: String(row.title),
    imageUrl: (row.image_url as string | null) ?? null,
    currency: String(row.currency),
    initialPrice: num(row.initial_price),
    currentPrice: num(row.current_price),
    lowestPrice: num(row.lowest_price),
    targetPrice: numOrNull(row.target_price),
    lastCheckedAt: iso(row.last_checked_at),
    lastError: (row.last_error as string | null) ?? null,
    createdAt: iso(row.created_at),
    history,
  };
}

function toAlert(row: Row): Alert {
  return {
    id: num(row.id),
    productId: num(row.product_id),
    productTitle: String(row.product_title),
    productUrl: String(row.product_url),
    reason: row.reason as Alert["reason"],
    referencePrice: num(row.reference_price),
    newPrice: num(row.new_price),
    dropPct: num(row.drop_pct),
    readAt: row.read_at ? iso(row.read_at) : null,
    createdAt: iso(row.created_at),
  };
}

export async function listProducts(): Promise<Product[]> {
  const sql = db();
  const rows = (await sql`select * from products order by created_at desc`) as Row[];
  if (rows.length === 0) return [];

  const ids = rows.map((r) => num(r.id));
  const historyRows = (await sql`
    select product_id, price, checked_at from (
      select product_id, price, checked_at,
             row_number() over (partition by product_id order by checked_at desc) as rn
      from price_history
      where product_id = any(${ids})
    ) h
    where rn <= ${HISTORY_POINTS}
    order by checked_at asc
  `) as Row[];

  const byProduct = new Map<number, PricePoint[]>();
  for (const h of historyRows) {
    const list = byProduct.get(num(h.product_id)) ?? [];
    list.push({ price: num(h.price), checkedAt: iso(h.checked_at) });
    byProduct.set(num(h.product_id), list);
  }
  return rows.map((r) => toProduct(r, byProduct.get(num(r.id)) ?? []));
}

export async function listAlerts(limit = 20): Promise<Alert[]> {
  const rows = (await db()`
    select a.*, p.title as product_title, p.url as product_url
    from alerts a join products p on p.id = a.product_id
    order by a.created_at desc
    limit ${limit}
  `) as Row[];
  return rows.map(toAlert);
}

export async function registerProduct(input: {
  url: string;
  title?: string | null;
  targetPrice?: number | null;
}): Promise<Product> {
  const sql = db();
  const parsed = parseProductUrl(input.url);

  const existing = (await sql`select id from products where url = ${parsed.url}`) as Row[];
  if (existing.length > 0) {
    throw new DuplicateProductError("Esse produto já está na sua wishlist.");
  }

  const snapshot = await fetchProductSnapshot({ ...parsed, titleHint: input.title });
  const title = input.title?.trim() || snapshot.title;

  const [row] = (await sql`
    insert into products
      (url, store, external_id, title, image_url, currency,
       initial_price, current_price, lowest_price, target_price)
    values
      (${parsed.url}, ${parsed.store}, ${parsed.externalId}, ${title}, ${snapshot.imageUrl},
       ${snapshot.currency}, ${snapshot.price}, ${snapshot.price}, ${snapshot.price},
       ${input.targetPrice ?? null})
    returning *
  `) as Row[];

  const [point] = (await sql`
    insert into price_history (product_id, price) values (${row.id}, ${snapshot.price})
    returning price, checked_at
  `) as Row[];

  return toProduct(row, [{ price: num(point.price), checkedAt: iso(point.checked_at) }]);
}

export interface CheckResult {
  productId: number;
  ok: boolean;
  price?: number;
  alert?: AlertNotification;
  error?: string;
}

/** Busca o preço atual, grava no histórico e cria um alerta se a regra disparar. */
export async function checkProduct(id: number): Promise<CheckResult> {
  const sql = db();
  const [row] = (await sql`select * from products where id = ${id}`) as Row[];
  if (!row) throw new NotFoundError("Produto não encontrado.");
  const product = toProduct(row);

  let price: number;
  try {
    const snapshot = await fetchProductSnapshot({
      url: product.url,
      store: product.store,
      externalId: product.externalId,
      titleHint: product.title,
    });
    price = snapshot.price;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await sql`update products set last_error = ${message}, last_checked_at = now() where id = ${id}`;
    return { productId: id, ok: false, error: message };
  }

  await sql`
    update products
    set current_price = ${price},
        lowest_price = least(lowest_price, ${price}),
        last_checked_at = now(),
        last_error = null
    where id = ${id}
  `;
  await sql`insert into price_history (product_id, price) values (${id}, ${price})`;

  const [last] = (await sql`
    select new_price from alerts where product_id = ${id} order by created_at desc limit 1
  `) as Row[];
  const [target] = (await sql`
    select 1 from alerts
    where product_id = ${id} and reason = 'target' and new_price <= ${product.targetPrice ?? 0}
    limit 1
  `) as Row[];

  const referencePrice = last ? num(last.new_price) : product.initialPrice;
  const decision = evaluatePriceChange({
    referencePrice,
    newPrice: price,
    targetPrice: product.targetPrice,
    thresholdPct: alertThreshold(),
    targetAlreadyHit: Boolean(target),
  });

  if (!decision.shouldAlert || !decision.reason) {
    return { productId: id, ok: true, price };
  }

  const [alertRow] = (await sql`
    insert into alerts (product_id, reason, reference_price, new_price, drop_pct)
    values (${id}, ${decision.reason}, ${referencePrice}, ${price}, ${decision.dropPct})
    returning id
  `) as Row[];

  return {
    productId: id,
    ok: true,
    price,
    alert: {
      alertId: num(alertRow.id),
      title: product.title,
      url: product.url,
      currency: product.currency,
      reason: decision.reason,
      referencePrice,
      newPrice: price,
      dropPct: decision.dropPct,
    },
  };
}

/** Checa todos os produtos (usado pelo cron) e envia um único e-mail com os alertas novos. */
export async function checkAllProducts(): Promise<{ checked: number; alerts: number; errors: number }> {
  const rows = (await db()`select id from products order by last_checked_at asc`) as Row[];
  const results: CheckResult[] = [];
  for (const r of rows) {
    results.push(await checkProduct(num(r.id)));
  }
  const alerts = results.flatMap((r) => (r.alert ? [r.alert] : []));
  await notify(alerts);
  return {
    checked: results.length,
    alerts: alerts.length,
    errors: results.filter((r) => !r.ok).length,
  };
}

export async function notify(alerts: AlertNotification[]): Promise<void> {
  if (alerts.length === 0) return;
  const sent = await sendAlertEmail(alerts);
  if (sent) {
    const ids = alerts.map((a) => a.alertId);
    await db()`update alerts set emailed_at = now() where id = any(${ids})`;
  }
}

export async function deleteProduct(id: number): Promise<void> {
  const rows = (await db()`delete from products where id = ${id} returning id`) as Row[];
  if (rows.length === 0) throw new NotFoundError("Produto não encontrado.");
}

export async function updateTargetPrice(id: number, targetPrice: number | null): Promise<void> {
  const rows = (await db()`
    update products set target_price = ${targetPrice} where id = ${id} returning id
  `) as Row[];
  if (rows.length === 0) throw new NotFoundError("Produto não encontrado.");
}

export async function markAlertRead(id: number): Promise<void> {
  await db()`update alerts set read_at = now() where id = ${id} and read_at is null`;
}

export async function markAllAlertsRead(): Promise<void> {
  await db()`update alerts set read_at = now() where read_at is null`;
}
