-- {PLATFORM} 0024: delivery by distance.
--
--   * Shops mark their spot and distance bands in config (no new columns). Orders keep the
--     customer's pin, pincode, distance and "fee waiting for the baker" flag in details.
--   * set_order_delivery_fee: the baker sets the delivery fee on an order that is still new,
--     or still waiting for its fee, before any payment. The total and the advance are worked
--     out again in the same locked step.
--   * set_order_status refuses to move an order past "new" while its delivery fee is waiting,
--     so the customer is never asked to pay before they see the full price.
--   Security invoker: row-level security still decides which orders staff reach.

create function public.set_order_delivery_fee(p_order_id uuid, p_delivery_paise int)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order record;
  v_percent int;
  v_total int;
  v_deposit int;
  v_row jsonb;
begin
  if p_delivery_paise is null or p_delivery_paise < 0 or p_delivery_paise > 500000 then
    raise exception 'invalid_delivery_fee' using errcode = 'P0001';
  end if;

  select o.id, o.shop_id, o.status, o.payment_status, o.paid_paise, o.subtotal_paise,
         o.deposit_paise, o.source, o.details, o.payment_report
    into v_order
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    return null;
  end if;

  if coalesce(v_order.details->>'method', '') <> 'delivery' then
    raise exception 'not_a_delivery' using errcode = 'P0001';
  end if;
  if v_order.status in ('cancelled', 'handed') then
    raise exception 'order_closed' using errcode = 'P0001';
  end if;
  if v_order.status <> 'new' and coalesce(v_order.details->>'deliveryFeePending', '') <> 'true' then
    raise exception 'order_already_confirmed' using errcode = 'P0001';
  end if;
  if v_order.payment_status <> 'unpaid' or v_order.paid_paise > 0
     or coalesce(v_order.payment_report->>'state', '') = 'waiting' then
    raise exception 'payment_already_started' using errcode = 'P0001';
  end if;

  v_total := v_order.subtotal_paise + p_delivery_paise;
  if v_order.source = 'site' then
    select least(100, greatest(0, coalesce((s.config->>'advancePercent')::int, 0)))
      into v_percent
    from public.shops s
    where s.id = v_order.shop_id;
    v_deposit := least(v_total, (ceil(v_total * coalesce(v_percent, 0) / 100.0 / 100.0) * 100)::int);
  else
    v_deposit := least(v_order.deposit_paise, v_total);
  end if;

  update public.orders o
  set delivery_paise = p_delivery_paise,
      total_paise = v_total,
      deposit_paise = v_deposit,
      details = o.details - 'deliveryFeePending'
  where o.id = p_order_id
  returning to_jsonb(o.*) into v_row;

  return v_row;
end;
$$;

revoke execute on function public.set_order_delivery_fee(uuid, int) from public, anon;
grant execute on function public.set_order_delivery_fee(uuid, int) to authenticated, service_role;

create or replace function public.set_order_status(p_order_id uuid, p_status text, p_at timestamptz)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current_status text;
  v_fee_pending boolean;
  v_row jsonb;
begin
  if p_status not in ('new', 'confirmed', 'preparing', 'ready', 'handed', 'cancelled') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  select o.status, coalesce(o.details->>'deliveryFeePending', '') = 'true'
    into v_current_status, v_fee_pending
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    return null;
  end if;

  if (v_current_status = 'cancelled' and p_status <> 'cancelled')
     or (v_current_status = 'handed' and p_status <> 'handed') then
    raise exception 'invalid_status_transition' using errcode = 'P0001';
  end if;

  if v_fee_pending and p_status not in ('new', 'cancelled') then
    raise exception 'delivery_fee_pending' using errcode = 'P0001';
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
