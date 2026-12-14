-- {PLATFORM} 0012: atomic dailyLimit checks inside place_order, terminal status guards
-- in set_order_status, and won-enquiry immutability trigger.

-- ---------------------------------------------------------------------------
-- place_order: enforce product dailyLimit atomically under the shop row lock
-- ---------------------------------------------------------------------------

drop function if exists public.place_order(uuid, jsonb, int);

create function public.place_order(
  p_shop_id uuid,
  p_order jsonb,
  p_slot_capacity int,
  p_daily_limits jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  -- Serialise orders per shop so concurrent slot and daily-limit checks cannot both pass.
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

  if p_daily_limits is not null and p_daily_limits <> '{}'::jsonb then
    if exists (
      with all_lines as (
        select elem
        from public.orders o,
             lateral jsonb_array_elements(coalesce(o.details->'lines', '[]'::jsonb)) as elem
        where o.shop_id = p_shop_id
          and o.fulfil_date = (p_order->>'fulfil_date')::date
          and o.status <> 'cancelled'
        union all
        select elem
        from jsonb_array_elements(coalesce(p_order->'details'->'lines', '[]'::jsonb)) as elem
      ),
      ordered_units as (
        select
          case when elem->>'type' = 'box' then item->>'productId' else elem->>'productId' end as product_id,
          sum(
            case
              when elem->>'type' = 'box' then coalesce((item->>'qty')::int, 0)
              else coalesce((elem->>'qty')::int, 0)
            end
          ) as total_qty
        from all_lines
        left join lateral jsonb_array_elements(
          case when elem->>'type' = 'box' then coalesce(elem->'items', '[]'::jsonb) else '[]'::jsonb end
        ) as item on elem->>'type' = 'box'
        group by 1
      )
      select 1
      from jsonb_each_text(p_daily_limits) as lim(product_id, max_qty)
      join ordered_units u on u.product_id = lim.product_id
      where u.total_qty > lim.max_qty::int
    ) then
      raise exception 'daily_limit_exceeded' using errcode = 'P0001';
    end if;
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

revoke execute on function public.place_order(uuid, jsonb, int, jsonb) from public, anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, int, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- set_order_status: prevent uncancelling or altering handed-over orders
-- ---------------------------------------------------------------------------

create or replace function public.set_order_status(p_order_id uuid, p_status text, p_at timestamptz)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_current_status text;
  v_row jsonb;
begin
  if p_status not in ('new', 'confirmed', 'preparing', 'ready', 'handed', 'cancelled') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  select o.status into v_current_status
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

-- ---------------------------------------------------------------------------
-- enquiries: once won and linked to an order, status and order_id cannot revert
-- ---------------------------------------------------------------------------

create function public.guard_won_enquiry()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'won' and (new.status <> 'won' or new.order_id is distinct from old.order_id) then
    raise exception 'already_converted' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger enquiries_guard_won
  before update on public.enquiries
  for each row
  execute function public.guard_won_enquiry();
