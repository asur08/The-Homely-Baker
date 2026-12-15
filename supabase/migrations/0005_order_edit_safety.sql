-- {PLATFORM} 0005: order edits that can't overwrite each other.
--
--   * Staff may update only the order and enquiry columns that change in normal work. Identity
--     (id, shop_id, code, access_token, created_at) is fixed after creation.
--   * set_order_status / set_order_payment change only their own columns in one statement, so a
--     phone marking an order paid and another moving it to "preparing" never undo each other.
--   * convert_enquiry_to_order locks the enquiry, inserts the order and marks the enquiry won in
--     one transaction: an enquiry converts exactly once.
--   All three are security invoker: row-level security still limits staff to their own shop.

-- ---------------------------------------------------------------------------
-- Column grants
-- ---------------------------------------------------------------------------

revoke update on public.orders from anon, authenticated;
grant update (status, payment_status, paid_paise, deposit_paise, fulfil_date, slot_id,
  subtotal_paise, delivery_paise, total_paise, details) on public.orders to authenticated;

revoke update on public.enquiries from anon, authenticated;
grant update (status, needed_date, quote_paise, deposit_paise, order_id, details)
  on public.enquiries to authenticated;

-- ISO-8601 in UTC with milliseconds, the same shape as JavaScript's toISOString().
create function public.iso_utc(p_at timestamptz)
returns text
language sql
immutable
set search_path = ''
as $$
  select to_char(p_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
$$;

-- ---------------------------------------------------------------------------
-- set_order_status
-- ---------------------------------------------------------------------------

create function public.set_order_status(p_order_id uuid, p_status text, p_at timestamptz)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row jsonb;
  v_at text := public.iso_utc(p_at);
begin
  if p_status not in ('new', 'confirmed', 'preparing', 'ready', 'handed', 'cancelled') then
    raise exception 'bad_status' using errcode = 'P0001';
  end if;

  update public.orders o
  set status = p_status,
      details = o.details
        || jsonb_build_object('statusChangedAt', v_at)
        || case
             when p_status = 'confirmed' and coalesce(o.details->>'confirmedAt', '') = ''
               then jsonb_build_object('confirmedAt', v_at)
             else '{}'::jsonb
           end
  where o.id = p_order_id
  returning to_jsonb(o.*) into v_row;

  if v_row is null then
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- set_order_payment
-- ---------------------------------------------------------------------------

create function public.set_order_payment(p_order_id uuid, p_payment_status text, p_paid_paise int)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_total int;
  v_row jsonb;
begin
  if p_payment_status not in ('unpaid', 'deposit_paid', 'paid') then
    raise exception 'bad_payment_status' using errcode = 'P0001';
  end if;

  select o.total_paise into v_total from public.orders o where o.id = p_order_id for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;
  if p_paid_paise is null or p_paid_paise < 0 or p_paid_paise > v_total then
    raise exception 'paid_exceeds_total' using errcode = 'P0001';
  end if;

  update public.orders o
  set payment_status = p_payment_status, paid_paise = p_paid_paise
  where o.id = p_order_id
  returning to_jsonb(o.*) into v_row;
  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- convert_enquiry_to_order: p_order uses the column names of orders (as orderToRow builds them);
-- shop_id always comes from the enquiry.
-- ---------------------------------------------------------------------------

create function public.convert_enquiry_to_order(p_enquiry_id uuid, p_order jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_shop_id uuid;
  v_status text;
  v_existing uuid;
  v_order_id uuid;
begin
  select e.shop_id, e.status, e.order_id into v_shop_id, v_status, v_existing
  from public.enquiries e
  where e.id = p_enquiry_id
  for update;
  if not found then
    raise exception 'enquiry_not_found' using errcode = 'P0002';
  end if;
  if v_existing is not null or v_status = 'won' then
    raise exception 'already_converted' using errcode = 'P0001';
  end if;

  insert into public.orders (id, shop_id, code, access_token, status, payment_status, paid_paise,
    deposit_paise, fulfil_date, slot_id, subtotal_paise, delivery_paise, total_paise, source, details)
  values (
    coalesce((p_order->>'id')::uuid, gen_random_uuid()),
    v_shop_id,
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
    coalesce(p_order->>'source', 'enquiry'),
    coalesce(p_order->'details', '{}'::jsonb)
  )
  returning id into v_order_id;

  update public.enquiries e set status = 'won', order_id = v_order_id where e.id = p_enquiry_id;
  return v_order_id;
end;
$$;

revoke execute on function public.iso_utc(timestamptz) from public, anon;
revoke execute on function public.set_order_status(uuid, text, timestamptz) from public, anon;
revoke execute on function public.set_order_payment(uuid, text, int) from public, anon;
revoke execute on function public.convert_enquiry_to_order(uuid, jsonb) from public, anon;
grant execute on function public.iso_utc(timestamptz) to authenticated, service_role;
grant execute on function public.set_order_status(uuid, text, timestamptz) to authenticated, service_role;
grant execute on function public.set_order_payment(uuid, text, int) to authenticated, service_role;
grant execute on function public.convert_enquiry_to_order(uuid, jsonb) to authenticated, service_role;
