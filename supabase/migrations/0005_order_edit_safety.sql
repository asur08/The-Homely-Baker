-- {PLATFORM} 0005: order edits that can't clobber each other.
--
--   * Staff may update only the order and enquiry columns that can change after creation.
--     id, shop_id, code, access_token, source and created_at stay as created.
--   * set_order_status / set_order_payment each touch only their own columns, so two phones
--     changing different things never overwrite each other.
--   * convert_enquiry_to_order turns a quoted enquiry into an order in one locked step.
--   All three are security invoker: row-level security still decides which rows staff reach.

-- ---------------------------------------------------------------------------
-- Column grants
-- ---------------------------------------------------------------------------

revoke update on public.orders from anon, authenticated;
grant update (status, payment_status, paid_paise, deposit_paise, fulfil_date, slot_id,
  subtotal_paise, delivery_paise, total_paise, details) on public.orders to authenticated;

revoke update on public.enquiries from anon, authenticated;
grant update (status, needed_date, quote_paise, deposit_paise, order_id, details)
  on public.enquiries to authenticated;

-- ---------------------------------------------------------------------------
-- Status and payment
-- ---------------------------------------------------------------------------

create function public.set_order_status(p_order_id uuid, p_status text, p_at timestamptz)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row jsonb;
begin
  if p_status not in ('new', 'confirmed', 'preparing', 'ready', 'handed', 'cancelled') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  update public.orders o
  set status = p_status,
      details = o.details
        || jsonb_build_object('statusChangedAt', p_at)
        || case
             when p_status = 'confirmed' and coalesce(o.details->>'confirmedAt', '') = ''
               then jsonb_build_object('confirmedAt', p_at)
             else '{}'::jsonb
           end
  where o.id = p_order_id
  returning to_jsonb(o.*) into v_row;

  return v_row;
end;
$$;

create function public.set_order_payment(p_order_id uuid, p_payment_status text, p_paid_paise int)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row jsonb;
begin
  if p_payment_status not in ('unpaid', 'deposit_paid', 'paid') then
    raise exception 'invalid_payment_status' using errcode = 'P0001';
  end if;
  if p_paid_paise is null or p_paid_paise < 0 then
    raise exception 'invalid_paid_amount' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.orders where id = p_order_id and p_paid_paise > total_paise) then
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
-- Enquiry → order, once
-- ---------------------------------------------------------------------------

create function public.convert_enquiry_to_order(p_enquiry_id uuid, p_order jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_enquiry record;
  v_order_id uuid;
begin
  select id, shop_id, status, order_id into v_enquiry
  from public.enquiries
  where id = p_enquiry_id
  for update;

  if not found then
    raise exception 'enquiry_not_found' using errcode = 'P0002';
  end if;
  if v_enquiry.order_id is not null or v_enquiry.status = 'won' then
    raise exception 'already_converted' using errcode = 'P0001';
  end if;

  insert into public.orders (id, shop_id, code, access_token, status, payment_status, paid_paise,
    deposit_paise, fulfil_date, slot_id, subtotal_paise, delivery_paise, total_paise, source, details)
  values (
    coalesce((p_order->>'id')::uuid, gen_random_uuid()),
    v_enquiry.shop_id,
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

  update public.enquiries set status = 'won', order_id = v_order_id where id = p_enquiry_id;

  return v_order_id;
end;
$$;

revoke execute on function public.set_order_status(uuid, text, timestamptz) from public, anon;
revoke execute on function public.set_order_payment(uuid, text, int) from public, anon;
revoke execute on function public.convert_enquiry_to_order(uuid, jsonb) from public, anon;
grant execute on function public.set_order_status(uuid, text, timestamptz) to authenticated, service_role;
grant execute on function public.set_order_payment(uuid, text, int) to authenticated, service_role;
grant execute on function public.convert_enquiry_to_order(uuid, jsonb) to authenticated, service_role;
