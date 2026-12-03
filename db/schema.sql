-- Produtos da wishlist
create table if not exists products (
  id              serial primary key,
  url             text        not null,
  store           text        not null,
  external_id     text,
  title           text        not null,
  image_url       text,
  currency        text        not null default 'BRL',
  initial_price   numeric(12,2) not null,
  current_price   numeric(12,2) not null,
  lowest_price    numeric(12,2) not null,
  target_price    numeric(12,2),
  last_checked_at timestamptz not null default now(),
  last_error      text,
  created_at      timestamptz not null default now()
);

create unique index if not exists products_url_key on products (url);

-- Cada checagem de preço vira um ponto no histórico
create table if not exists price_history (
  id          bigserial primary key,
  product_id  integer not null references products (id) on delete cascade,
  price       numeric(12,2) not null,
  checked_at  timestamptz not null default now()
);

create index if not exists price_history_product_idx on price_history (product_id, checked_at);

-- Alertas de queda de preço
create table if not exists alerts (
  id               serial primary key,
  product_id       integer not null references products (id) on delete cascade,
  reason           text not null check (reason in ('drop', 'target')),
  reference_price  numeric(12,2) not null,
  new_price        numeric(12,2) not null,
  drop_pct         numeric(6,2)  not null,
  read_at          timestamptz,
  emailed_at       timestamptz,
  created_at       timestamptz not null default now()
);

create index if not exists alerts_product_idx on alerts (product_id, created_at desc);
