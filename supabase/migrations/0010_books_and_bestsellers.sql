-- {PLATFORM} 0010: the baker's private books, and the public "Bestseller" tag.
--
--   expenses:        costs the baker types in by hand (date, item, paise), for the monthly
--                    money report. Staff only.
--   product_costs:   what one unit of an item costs to make, for the profit view. Staff only:
--                    products.details is public, so costs live in their own table.
--   get_bestsellers: a shop's top 3 items by units sold in the last 90 days (at least 3 units,
--                    cancelled orders left out). Returns ids only, never counts or slow sellers.
--                    lib/bestsellers.ts follows the same rule in demo mode.
--
-- Birthday and anniversary reminders need no table: they are saved on the order (details).

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  day date not null,
  item text not null check (char_length(btrim(item)) between 1 and 80),
  amount_paise int not null check (amount_paise > 0 and amount_paise <= 100000000),
  created_at timestamptz not null default now()
);

create index expenses_shop_day_idx on public.expenses (shop_id, day);

alter table public.expenses enable row level security;

create policy expenses_staff_read on public.expenses
  for select to authenticated using (public.is_shop_staff(shop_id));
create policy expenses_staff_insert on public.expenses
  for insert to authenticated with check (public.is_shop_staff(shop_id));
create policy expenses_staff_update on public.expenses
  for update to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));
create policy expenses_staff_delete on public.expenses
  for delete to authenticated using (public.is_shop_staff(shop_id));

revoke all on public.expenses from anon;

create table public.product_costs (
  shop_id uuid not null references public.shops on delete cascade,
  product_id text not null check (char_length(product_id) between 1 and 80),
  cost_paise int not null check (cost_paise >= 0 and cost_paise <= 100000000),
  updated_at timestamptz not null default now(),
  primary key (shop_id, product_id)
);

alter table public.product_costs enable row level security;

create policy product_costs_staff_read on public.product_costs
  for select to authenticated using (public.is_shop_staff(shop_id));
create policy product_costs_staff_insert on public.product_costs
  for insert to authenticated with check (public.is_shop_staff(shop_id));
create policy product_costs_staff_update on public.product_costs
  for update to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));
create policy product_costs_staff_delete on public.product_costs
  for delete to authenticated using (public.is_shop_staff(shop_id));

revoke all on public.product_costs from anon;

-- ---------------------------------------------------------------------------
-- get_bestsellers
-- ---------------------------------------------------------------------------

create function public.get_bestsellers(p_slug text)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  with shop as (
    select id from public.shops where slug = p_slug and active
  ),
  order_lines as (
    select line
    from public.orders o
    join shop on o.shop_id = shop.id
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(o.details->'lines') = 'array' then o.details->'lines' else '[]'::jsonb end
    ) as line
    where o.status <> 'cancelled'
      and o.created_at >= now() - interval '90 days'
  ),
  units as (
    select line->>'productId' as product_id, line->>'qty' as qty
    from order_lines
    where line->>'type' in ('simple', 'options')
    union all
    select item->>'productId', item->>'qty'
    from order_lines
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(line->'items') = 'array' then line->'items' else '[]'::jsonb end
    ) as item
    where line->>'type' = 'box'
  ),
  totals as (
    select product_id, sum(qty::int) as sold
    from units
    where product_id is not null and qty ~ '^[0-9]{1,4}$'
    group by product_id
    having sum(qty::int) >= 3
    order by sum(qty::int) desc, product_id collate "C"
    limit 3
  )
  select coalesce(array_agg(product_id order by sold desc, product_id collate "C"), '{}'::text[]) from totals;
$$;

revoke execute on function public.get_bestsellers(text) from public;
grant execute on function public.get_bestsellers(text) to anon, authenticated, service_role;
