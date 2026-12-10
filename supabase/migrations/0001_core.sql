-- {PLATFORM} core schema: shops and their per-shop data, with row-level security.
--
-- Tenancy rules:
--   * Every tenant row carries shop_id; staff reach rows only through is_shop_staff(shop_id).
--   * Customers (anon) never write tables. The server inserts orders with the service role
--     via place_order(); customers read their own order only via get_order_for_customer().
--   * Money is integer paise (*_paise columns).

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  custom_domain text unique,
  plan text not null default 'free' check (plan in ('free', 'baker', 'pro')),
  config jsonb not null,
  copy jsonb not null,
  active boolean not null default true,
  created_at timestamptz default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  product_id text not null,
  details jsonb not null,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz default now(),
  unique (shop_id, product_id)
);

create table public.staff (
  shop_id uuid not null references public.shops on delete cascade,
  user_id uuid not null,
  role text not null default 'owner',
  created_at timestamptz default now(),
  primary key (shop_id, user_id)
);

create index staff_user_id_idx on public.staff (user_id);

create table public.shop_settings (
  shop_id uuid primary key references public.shops on delete cascade,
  taking_orders boolean not null default true,
  chime boolean not null default true,
  created_at timestamptz default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  code text not null,
  access_token text not null,
  status text not null,
  payment_status text not null,
  paid_paise int not null default 0,
  deposit_paise int not null default 0,
  fulfil_date date not null,
  slot_id text,
  subtotal_paise int not null,
  delivery_paise int not null,
  total_paise int not null,
  source text not null,
  details jsonb not null, -- customer fields, lines, note, address, timestamps
  created_at timestamptz default now(),
  unique (shop_id, code),
  -- Target for the composite foreign keys below, so a row can only link to an order of its own shop.
  unique (shop_id, id)
);

create index orders_shop_fulfil_date_idx on public.orders (shop_id, fulfil_date);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  status text not null,
  needed_date date not null,
  quote_paise int,
  deposit_paise int,
  order_id uuid,
  details jsonb not null,
  created_at timestamptz default now(),
  foreign key (shop_id, order_id) references public.orders (shop_id, id)
);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  offer_id text not null,
  active boolean not null,
  details jsonb not null,
  created_at timestamptz default now(),
  unique (shop_id, offer_id)
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  order_id uuid,
  order_code text not null,
  details jsonb not null,
  created_at timestamptz default now(),
  unique (shop_id, order_code),
  foreign key (shop_id, order_id) references public.orders (shop_id, id)
);

-- ---------------------------------------------------------------------------
-- is_shop_staff: the single source of staff access. Security definer so policies can
-- consult staff without granting read access to it; it only ever answers about auth.uid().
-- ---------------------------------------------------------------------------

create function public.is_shop_staff(p_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff s
    where s.shop_id = p_shop_id and s.user_id = auth.uid()
  );
$$;

revoke execute on function public.is_shop_staff(uuid) from public;
grant execute on function public.is_shop_staff(uuid) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Row-level security. No table has an insert policy for anon; inserts of customer data
-- come from the server's service role (which bypasses RLS).
-- ---------------------------------------------------------------------------

alter table public.shops enable row level security;
alter table public.products enable row level security;
alter table public.staff enable row level security;
alter table public.shop_settings enable row level security;
alter table public.orders enable row level security;
alter table public.enquiries enable row level security;
alter table public.offers enable row level security;
alter table public.feedback enable row level security;

-- shops: public storefront reads active shops; staff read and edit their own shop.
create policy shops_public_read on public.shops
  for select to anon, authenticated using (active);
create policy shops_staff_read on public.shops
  for select to authenticated using (public.is_shop_staff(id));
create policy shops_staff_update on public.shops
  for update to authenticated
  using (public.is_shop_staff(id)) with check (public.is_shop_staff(id));
-- Staff may edit content only: plan (billing), slug and custom_domain stay server-controlled.
revoke update on public.shops from anon, authenticated;
grant update (config, copy, active) on public.shops to authenticated;

-- products: public reads active products; staff manage their own shop's products.
create policy products_public_read on public.products
  for select to anon, authenticated using (active);
create policy products_staff_all on public.products
  for all to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

-- offers: public reads active offers; staff manage their own shop's offers.
create policy offers_public_read on public.offers
  for select to anon, authenticated using (active);
create policy offers_staff_all on public.offers
  for all to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

-- staff: a signed-in user may see their own memberships. No write policies: membership is
-- granted by the server only (otherwise a user could add themselves to any shop).
create policy staff_read_own on public.staff
  for select to authenticated using (user_id = auth.uid());

-- shop_settings: anyone may read (the storefront must know about pauses); staff update.
create policy shop_settings_public_read on public.shop_settings
  for select to anon, authenticated using (true);
create policy shop_settings_staff_update on public.shop_settings
  for update to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

-- orders, enquiries, feedback: staff of the shop only, select and update.
create policy orders_staff_read on public.orders
  for select to authenticated using (public.is_shop_staff(shop_id));
create policy orders_staff_update on public.orders
  for update to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy enquiries_staff_read on public.enquiries
  for select to authenticated using (public.is_shop_staff(shop_id));
create policy enquiries_staff_update on public.enquiries
  for update to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

create policy feedback_staff_read on public.feedback
  for select to authenticated using (public.is_shop_staff(shop_id));
create policy feedback_staff_update on public.feedback
  for update to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));

-- ---------------------------------------------------------------------------
-- place_order: the only way orders are created. Called by the server with the service role.
-- p_order keys are orders column names (snake_case); shop_id always comes from p_shop_id.
-- ---------------------------------------------------------------------------

create function public.place_order(p_shop_id uuid, p_order jsonb, p_slot_capacity int)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  -- Serialise orders per shop so concurrent slot checks cannot both pass.
  perform 1 from public.shops where id = p_shop_id for update;
  if not found then
    raise exception 'shop_not_found' using errcode = 'P0002';
  end if;

  if p_order->>'slot_id' is not null and (
    select count(*) from public.orders
    where shop_id = p_shop_id
      and fulfil_date = (p_order->>'fulfil_date')::date
      and slot_id = p_order->>'slot_id'
      and status <> 'cancelled'
  ) >= p_slot_capacity then
    raise exception 'slot_full' using errcode = 'P0001';
  end if;

  insert into public.orders (
    shop_id, code, access_token, status, payment_status, paid_paise, deposit_paise,
    fulfil_date, slot_id, subtotal_paise, delivery_paise, total_paise, source, details
  ) values (
    p_shop_id,
    p_order->>'code',
    p_order->>'access_token',
    p_order->>'status',
    p_order->>'payment_status',
    coalesce((p_order->>'paid_paise')::int, 0),
    coalesce((p_order->>'deposit_paise')::int, 0),
    (p_order->>'fulfil_date')::date,
    p_order->>'slot_id',
    (p_order->>'subtotal_paise')::int,
    (p_order->>'delivery_paise')::int,
    (p_order->>'total_paise')::int,
    p_order->>'source',
    p_order->'details'
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Supabase grants execute on new functions to anon and authenticated by default, so
-- revoking from public alone is not enough.
revoke execute on function public.place_order(uuid, jsonb, int) from public, anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, int) to service_role;

-- ---------------------------------------------------------------------------
-- get_order_for_customer: a customer's order-status lookup. Returns the order only when
-- slug, code (case-insensitive) and a non-empty access token all match; otherwise null.
-- ---------------------------------------------------------------------------

create function public.get_order_for_customer(p_slug text, p_code text, p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select to_jsonb(o.*)
  from public.orders o
  join public.shops s on s.id = o.shop_id
  where s.slug = p_slug
    and upper(o.code) = upper(p_code)
    and coalesce(p_token, '') <> ''
    and o.access_token = p_token
  limit 1;
$$;

revoke execute on function public.get_order_for_customer(text, text, text) from public;
grant execute on function public.get_order_for_customer(text, text, text) to anon, authenticated;
