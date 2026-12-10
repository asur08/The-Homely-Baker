-- {PLATFORM} 0003: staff enquiry conversion, realtime, paid cap and token-checked customer feedback.
--
--   * Staff may insert orders for their own shop (converting a quoted enquiry into an order).
--     Customer orders still go through place_order() with the service role.
--   * orders and enquiries are published to Supabase Realtime (the kitchen board listens).
--   * paid_paise can never exceed total_paise.
--   * Customers have no table access to feedback. They submit, read and mark it only through the
--     functions below, which require the order's access token (as get_order_for_customer does),
--     so an order code alone never reads or writes another customer's feedback.

-- ---------------------------------------------------------------------------
-- Staff insert orders for their own shop.
-- ---------------------------------------------------------------------------

create policy orders_staff_insert on public.orders
  for insert to authenticated with check (public.is_shop_staff(shop_id));

-- ---------------------------------------------------------------------------
-- Realtime: only where the publication exists (it does on Supabase, not in plain Postgres).
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
    ) then
      alter publication supabase_realtime add table public.orders;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'enquiries'
    ) then
      alter publication supabase_realtime add table public.enquiries;
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Money: a payment can never exceed the order total.
-- ---------------------------------------------------------------------------

alter table public.orders
  add constraint orders_paid_within_total check (paid_paise >= 0 and paid_paise <= total_paise);

-- ---------------------------------------------------------------------------
-- submit_feedback_for_customer: saves (or replaces) the feedback of the order matching slug,
-- code (case-insensitive) and a non-empty access token. Returns the feedback row as jsonb, or
-- null when nothing matches. Only rating, tags and comment come from the caller; the order id,
-- canonical code and customer name come from the order. A repeat submission keeps googleClicked.
-- ---------------------------------------------------------------------------

create function public.submit_feedback_for_customer(p_slug text, p_code text, p_token text, p_details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order record;
  v_tags jsonb := coalesce(p_details->'tags', '[]'::jsonb);
  v_comment text := coalesce(p_details->>'comment', '');
  v_valid boolean;
  v_row public.feedback;
begin
  select o.id, o.shop_id, o.code, o.details->>'customerName' as customer_name
  into v_order
  from public.orders o
  join public.shops s on s.id = o.shop_id
  where s.slug = p_slug
    and s.active
    and upper(o.code) = upper(p_code)
    and coalesce(p_token, '') <> ''
    and o.access_token = p_token
  limit 1;
  if not found then
    return null;
  end if;

  -- Types first, then values (SQL does not promise to short-circuit, so casts wait for type checks).
  v_valid := coalesce(
    jsonb_typeof(p_details->'rating') = 'number'
      and jsonb_typeof(v_tags) = 'array'
      and (not p_details ? 'comment' or jsonb_typeof(p_details->'comment') = 'string'),
    false
  );
  if v_valid then
    v_valid := (p_details->>'rating')::numeric in (1, 2, 3, 4, 5)
      and jsonb_array_length(v_tags) <= 5
      and length(v_comment) <= 400
      and not exists (
        select 1 from jsonb_array_elements(v_tags) t
        where jsonb_typeof(t) <> 'string' or length(t #>> '{}') not between 1 and 32
      );
  end if;
  if not v_valid then
    raise exception 'invalid_feedback' using errcode = '22023';
  end if;

  insert into public.feedback as f (shop_id, order_id, order_code, details)
  values (
    v_order.shop_id,
    v_order.id,
    v_order.code,
    jsonb_build_object(
      'customerName', coalesce(v_order.customer_name, ''),
      'rating', (p_details->>'rating')::int,
      'tags', v_tags,
      'comment', v_comment,
      'googleClicked', false,
      'createdAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    )
  )
  on conflict (shop_id, order_code) do update
    set order_id = excluded.order_id,
        details = excluded.details
          || jsonb_build_object('googleClicked', coalesce((f.details->>'googleClicked')::boolean, false))
  returning * into v_row;

  return to_jsonb(v_row);
end;
$$;

revoke execute on function public.submit_feedback_for_customer(text, text, text, jsonb) from public;
grant execute on function public.submit_feedback_for_customer(text, text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- get_feedback_for_customer: the feedback of the order matching slug, code and token, or null.
-- ---------------------------------------------------------------------------

create function public.get_feedback_for_customer(p_slug text, p_code text, p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select to_jsonb(f.*)
  from public.feedback f
  join public.orders o on o.shop_id = f.shop_id and o.id = f.order_id
  join public.shops s on s.id = o.shop_id
  where s.slug = p_slug
    and s.active
    and upper(o.code) = upper(p_code)
    and coalesce(p_token, '') <> ''
    and o.access_token = p_token
  limit 1;
$$;

revoke execute on function public.get_feedback_for_customer(text, text, text) from public;
grant execute on function public.get_feedback_for_customer(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- mark_feedback_google_clicked_for_customer: sets googleClicked on one feedback row when the
-- token matches its order. Returns whether a row was updated.
-- ---------------------------------------------------------------------------

create function public.mark_feedback_google_clicked_for_customer(p_slug text, p_feedback_id uuid, p_token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.feedback f
  set details = f.details || '{"googleClicked": true}'::jsonb
  where f.id = p_feedback_id
    and exists (
      select 1
      from public.orders o
      join public.shops s on s.id = o.shop_id
      where o.shop_id = f.shop_id
        and o.id = f.order_id
        and s.slug = p_slug
        and s.active
        and coalesce(p_token, '') <> ''
        and o.access_token = p_token
    );
  return found;
end;
$$;

revoke execute on function public.mark_feedback_google_clicked_for_customer(text, uuid, text) from public;
grant execute on function public.mark_feedback_google_clicked_for_customer(text, uuid, text) to anon, authenticated;
