-- {PLATFORM} 0004: baker sign-up and "sold out today".
--
--   * create_shop_for_owner(): the server (service role) creates a shop, its owner, its settings and
--     its first products in one transaction. One shop per user for now.
--   * sold_out: which products are sold out on which day. The storefront reads it; staff edit it.

-- ---------------------------------------------------------------------------
-- create_shop_for_owner
-- ---------------------------------------------------------------------------

create function public.create_shop_for_owner(
  p_user_id uuid,
  p_slug text,
  p_config jsonb,
  p_copy jsonb,
  p_products jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop_id uuid;
begin
  -- Two sign-ups from the same person at once must not both pass the checks below.
  perform pg_advisory_xact_lock(hashtext('create_shop_for_owner:' || p_user_id::text));

  if exists (select 1 from public.staff s where s.user_id = p_user_id) then
    raise exception 'already_has_shop' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.shops s where s.slug = p_slug) then
    raise exception 'slug_taken' using errcode = 'P0001';
  end if;

  begin
    insert into public.shops (slug, config, copy, active, plan)
    values (p_slug, p_config, p_copy, true, 'free')
    returning id into v_shop_id;
  exception when unique_violation then
    raise exception 'slug_taken' using errcode = 'P0001';
  end;

  insert into public.staff (shop_id, user_id, role) values (v_shop_id, p_user_id, 'owner');
  insert into public.shop_settings (shop_id) values (v_shop_id);

  insert into public.products (shop_id, product_id, details, active, sort)
  select
    v_shop_id,
    e->>'product_id',
    e->'details',
    coalesce((e->'details'->>'active')::boolean, true),
    coalesce((e->>'sort')::int, 0)
  from jsonb_array_elements(coalesce(p_products, '[]'::jsonb)) as e;

  return v_shop_id;
end;
$$;

revoke execute on function public.create_shop_for_owner(uuid, text, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_shop_for_owner(uuid, text, jsonb, jsonb, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- sold_out: one row per shop and day; an empty list means nothing is sold out.
-- ---------------------------------------------------------------------------

create table public.sold_out (
  shop_id uuid not null references public.shops on delete cascade,
  day date not null,
  product_ids text[] not null default '{}',
  primary key (shop_id, day)
);

alter table public.sold_out enable row level security;

create policy sold_out_public_read on public.sold_out
  for select to anon, authenticated using (public.is_shop_active(shop_id));
create policy sold_out_staff_read on public.sold_out
  for select to authenticated using (public.is_shop_staff(shop_id));
create policy sold_out_staff_insert on public.sold_out
  for insert to authenticated with check (public.is_shop_staff(shop_id));
create policy sold_out_staff_update on public.sold_out
  for update to authenticated
  using (public.is_shop_staff(shop_id)) with check (public.is_shop_staff(shop_id));
create policy sold_out_staff_delete on public.sold_out
  for delete to authenticated using (public.is_shop_staff(shop_id));

-- Realtime: only where the publication exists (it does on Supabase, not in plain Postgres).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sold_out'
    ) then
      alter publication supabase_realtime add table public.sold_out;
    end if;
  end if;
end;
$$;
