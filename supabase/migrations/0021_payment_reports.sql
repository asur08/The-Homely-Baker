-- {PLATFORM} 0021: the "I've paid" step (plan of 27 Dec 2026).
--
-- After paying by UPI, a customer types the 12-digit UPI reference (UTR) from their payment app.
-- The baker checks their own bank or UPI app and taps "Found it" or "Can't find it". A reference is
-- only the customer's word: nothing is marked paid until the baker taps "Found it".
--
--   * payment_reports: every report, with what the baker decided. A reference is used once per
--     shop (waiting or found), so one real payment can't be reported on two orders.
--   * orders.payment_report: the latest report that is still open (waiting) or was not found, so
--     the kitchen board and the customer's order page see it with the order (and over Realtime).
--     Only these functions write it: staff have no update grant on it (column grants, 0005).
--   * report_payment_for_customer: service role only. The API route checks rate limits first and
--     then alerts the baker. Needs the order's private link token.
--   * confirm_payment_report / dismiss_payment_report: staff of the order's shop.
-- Applied to the live database 27 Dec 2026, on Anand's ask to put it live now.

alter table public.orders
  add column payment_report jsonb,
  add column payment_report_count int not null default 0,
  add column payment_report_misses int not null default 0;

create table public.payment_reports (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  stage text not null check (stage in ('deposit', 'balance', 'full')),
  amount_paise int not null check (amount_paise > 0),
  reference text not null check (reference ~ '^[0-9]{12}$'),
  payer_name text check (payer_name is null or char_length(payer_name) between 1 and 60),
  state text not null default 'waiting' check (state in ('waiting', 'found', 'not_found', 'replaced')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid
);

create index payment_reports_order_idx on public.payment_reports (order_id);
-- One waiting report per order, and a reference used once per shop while waiting or found.
create unique index payment_reports_one_waiting_idx on public.payment_reports (order_id) where state = 'waiting';
create unique index payment_reports_shop_reference_idx on public.payment_reports (shop_id, reference)
  where state in ('waiting', 'found');

alter table public.payment_reports enable row level security;

create policy payment_reports_staff_read on public.payment_reports
  for select to authenticated using (public.is_shop_staff(shop_id));

-- Nobody writes the table directly: the functions below do.
revoke insert, update, delete on public.payment_reports from anon, authenticated;
revoke select on public.payment_reports from anon;

-- ---------------------------------------------------------------------------------------------
-- Customer: report a payment
-- ---------------------------------------------------------------------------------------------

create function public.report_payment_for_customer(
  p_slug text,
  p_code text,
  p_token text,
  p_reference text,
  p_payer_name text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_stage text;
  v_amount int;
  v_payer text := nullif(btrim(coalesce(p_payer_name, '')), '');
  v_report public.payment_reports%rowtype;
  v_saved jsonb;
begin
  if p_reference is null or p_reference !~ '^[0-9]{12}$' or p_reference ~ '^([0-9])\1{11}$' then
    raise exception 'bad_reference' using errcode = 'P0001';
  end if;
  if v_payer is not null and char_length(v_payer) > 60 then
    raise exception 'bad_payer_name' using errcode = 'P0001';
  end if;

  select o.* into v_order
  from public.orders o
  join public.shops s on s.id = o.shop_id
  where s.slug = p_slug
    and s.active
    and upper(o.code) = upper(p_code)
    and coalesce(p_token, '') <> ''
    and o.access_token = p_token
  for update of o;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  -- The same rule as the UPI link (lib/upi.ts): advance first, then the balance, else the total.
  if v_order.payment_status = 'unpaid' and v_order.deposit_paise > 0 then
    v_stage := 'deposit';
    v_amount := v_order.deposit_paise;
  elsif v_order.payment_status = 'deposit_paid' then
    v_stage := 'balance';
    v_amount := v_order.total_paise - v_order.paid_paise;
  else
    v_stage := 'full';
    v_amount := v_order.total_paise;
  end if;

  if v_order.status not in ('confirmed', 'preparing', 'ready')
     or v_order.payment_status = 'paid'
     or v_amount <= 0 then
    raise exception 'not_payable' using errcode = 'P0001';
  end if;
  if v_order.payment_report_misses >= 2 then
    raise exception 'reports_closed' using errcode = 'P0001';
  end if;
  if v_order.payment_report_count >= 5 then
    raise exception 'too_many_reports' using errcode = 'P0001';
  end if;

  -- A new report while one waits replaces it ("Fix the reference").
  update public.payment_reports
  set state = 'replaced', decided_at = now()
  where order_id = v_order.id and state = 'waiting';

  if exists (
    select 1 from public.payment_reports r
    where r.shop_id = v_order.shop_id and r.reference = p_reference and r.state in ('waiting', 'found')
  ) then
    raise exception 'reference_used' using errcode = 'P0001';
  end if;

  insert into public.payment_reports (shop_id, order_id, stage, amount_paise, reference, payer_name)
  values (v_order.shop_id, v_order.id, v_stage, v_amount, p_reference, v_payer)
  returning * into v_report;

  update public.orders o
  set payment_report = jsonb_strip_nulls(jsonb_build_object(
        'id', v_report.id,
        'stage', v_report.stage,
        'amountPaise', v_report.amount_paise,
        'reference', v_report.reference,
        'payerName', v_report.payer_name,
        'state', 'waiting',
        'reportedAt', v_report.created_at
      )),
      payment_report_count = o.payment_report_count + 1
  where o.id = v_order.id
  returning to_jsonb(o.*) into v_saved;

  return v_saved;
end;
$$;

revoke execute on function public.report_payment_for_customer(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.report_payment_for_customer(text, text, text, text, text) to service_role;

-- ---------------------------------------------------------------------------------------------
-- Baker: "Found it" and "Can't find it"
-- ---------------------------------------------------------------------------------------------

-- Locks the order, checks the caller is its shop's staff and that p_report_id is its open report.
create function public.open_payment_report(p_order_id uuid, p_report_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or not public.is_shop_staff(v_order.shop_id) then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;
  if v_order.payment_report is null
     or v_order.payment_report->>'state' <> 'waiting'
     or v_order.payment_report->>'id' <> p_report_id::text then
    raise exception 'report_gone' using errcode = 'P0001';
  end if;
  return v_order;
end;
$$;

revoke execute on function public.open_payment_report(uuid, uuid) from public, anon, authenticated;

create function public.confirm_payment_report(p_order_id uuid, p_report_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_rank_now int;
  v_rank_new int;
  v_saved jsonb;
begin
  v_order := public.open_payment_report(p_order_id, p_report_id);
  -- Never lowers a payment the baker already recorded by hand: take the higher of the two.
  v_rank_now := case v_order.payment_status when 'paid' then 2 when 'deposit_paid' then 1 else 0 end;
  v_rank_new := case v_order.payment_report->>'stage' when 'deposit' then 1 else 2 end;

  update public.payment_reports
  set state = 'found', decided_at = now(), decided_by = auth.uid()
  where id = p_report_id;

  update public.orders o
  set payment_report = null,
      payment_status = case when v_rank_new > v_rank_now
                         then case when v_rank_new = 2 then 'paid' else 'deposit_paid' end
                         else o.payment_status end,
      paid_paise = case when v_rank_new > v_rank_now
                     then case when v_rank_new = 2 then o.total_paise else greatest(o.paid_paise, o.deposit_paise) end
                     else o.paid_paise end
  where o.id = p_order_id
  returning to_jsonb(o.*) into v_saved;

  return v_saved;
end;
$$;

create function public.dismiss_payment_report(p_order_id uuid, p_report_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_saved jsonb;
begin
  v_order := public.open_payment_report(p_order_id, p_report_id);
  update public.payment_reports
  set state = 'not_found', decided_at = now(), decided_by = auth.uid()
  where id = p_report_id;

  update public.orders o
  set payment_report = o.payment_report || jsonb_build_object('state', 'not_found'),
      payment_report_misses = o.payment_report_misses + 1
  where o.id = p_order_id
  returning to_jsonb(o.*) into v_saved;

  return v_saved;
end;
$$;

revoke execute on function public.confirm_payment_report(uuid, uuid) from public, anon;
grant execute on function public.confirm_payment_report(uuid, uuid) to authenticated;
revoke execute on function public.dismiss_payment_report(uuid, uuid) from public, anon;
grant execute on function public.dismiss_payment_report(uuid, uuid) to authenticated;
