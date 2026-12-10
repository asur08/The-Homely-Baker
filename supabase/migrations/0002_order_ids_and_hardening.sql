-- {PLATFORM} 0002: caller-chosen order ids, case-insensitive order codes, inactive shops hidden.
--
--   * place_order takes the order id from p_order->>'id' when present, so the server's Order.id
--     equals the database id. Every other behaviour of 0001's place_order is kept.
--   * Order codes are unique per shop regardless of case (customer lookups use upper(code)).
--   * A shop with active = false disappears from the public storefront: its products, offers and
--     settings are not publicly readable, customer order lookups return null and place_order
--     raises shop_not_found. Its staff keep access to their own rows.

-- ---------------------------------------------------------------------------
-- is_shop_active: security definer so public policies need no read access to shops.
-- ---------------------------------------------------------------------------

create function public.is_shop_active(p_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.shops s where s.id = p_shop_id and s.active);
$$;

revoke execute on function public.is_shop_active(uuid) from public;
grant execute on function public.is_shop_active(uuid) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Case-insensitive unique order codes per shop.
-- ---------------------------------------------------------------------------

create unique index orders_shop_upper_code_idx on public.orders (shop_id, upper(code));

-- ---------------------------------------------------------------------------
-- Public reads require an active shop.
-- ---------------------------------------------------------------------------

drop policy products_public_read on public.products;
create policy products_public_read on public.products
  for select to anon, authenticated using (active and public.is_shop_active(shop_id));

drop policy offers_public_read on public.offers;
create policy offers_public_read on public.offers
  for select to anon, authenticated using (active and public.is_shop_active(shop_id));

drop policy shop_settings_public_read on public.shop_settings;
create policy shop_settings_public_read on public.shop_settings
  for select to anon, authenticated using (public.is_shop_active(shop_id));
-- Staff must still see (and therefore update) their own settings while their shop is inactive.
create policy shop_settings_staff_read on public.shop_settings
  for select to authenticated using (public.is_shop_staff(shop_id));

-- ---------------------------------------------------------------------------
-- place_order: as in 0001, plus the caller's id and an active-shop check.
-- ---------------------------------------------------------------------------

create or replace function public.place_order(p_shop_id uuid, p_order jsonb, p_slot_capacity int)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  -- Serialise orders per shop so concurrent slot checks cannot both pass.
  perform 1 from public.shops where id = p_shop_id and active for update;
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
    id, shop_id, code, access_token, status, payment_status, paid_paise, deposit_paise,
    fulfil_date, slot_id, subtotal_paise, delivery_paise, total_paise, source, details
  ) values (
    coalesce((p_order->>'id')::uuid, gen_random_uuid()),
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

revoke execute on function public.place_order(uuid, jsonb, int) from public, anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, int) to service_role;

-- ---------------------------------------------------------------------------
-- get_order_for_customer: as in 0001, but only for active shops.
-- ---------------------------------------------------------------------------

create or replace function public.get_order_for_customer(p_slug text, p_code text, p_token text)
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
    and s.active
    and upper(o.code) = upper(p_code)
    and coalesce(p_token, '') <> ''
    and o.access_token = p_token
  limit 1;
$$;

revoke execute on function public.get_order_for_customer(text, text, text) from public;
grant execute on function public.get_order_for_customer(text, text, text) to anon, authenticated;
