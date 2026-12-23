-- {PLATFORM} 0015: fixes from the 19 Dec 2026 security check.
--
--   * is_fssai_verified(shop): true only for an FSSAI number a platform admin approved and that
--     has not expired. Find a baker now lists only such shops and shows its tick from this, never
--     from the text a baker typed in their settings.
--   * guard_shop_config trigger: when a signed-in baker saves their shop settings,
--       - the Google rating stays as the server last set it (bakers can't award themselves stars),
--       - settings must stay a JSON object with a name (pages also skip a broken shop),
--       - a name that copies another shop's name is refused ('name_taken'),
--       - changes to the UPI ID, UPI name and WhatsApp number are written to shop_change_log,
--         so the kitchen can warn the baker if someone else changed where money goes.
--   * create_shop_for_owner refuses a name another shop already uses ('name_taken').
--   * blocked_customers: phone numbers a shop has blocked. Staff-only; the order and enquiry
--     routes (service role) refuse these numbers.
--   * list_stale_reference_photos(): customer photos never attached to an order or enquiry,
--     for the daily clean-up (service role only; skipped without Supabase Storage).
--   * Table privileges the website never uses (TRUNCATE, REFERENCES, TRIGGER) are taken away
--     from the browser roles.

-- Shop names compared without case, spaces or punctuation: "Amma's Cakes" = "ammascakes".
create function public.shop_name_key(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9]', '', 'g');
$$;

-- ---------------------------------------------------------------------------------------------
-- FSSAI tick from the admin's approval only
-- ---------------------------------------------------------------------------------------------
create function public.is_fssai_verified(p_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.fssai_checks c
    where c.shop_id = p_shop_id
      and c.status = 'approved'
      and (c.valid_till is null or c.valid_till >= (now() at time zone 'Asia/Kolkata')::date)
  );
$$;

revoke execute on function public.is_fssai_verified(uuid) from public;
grant execute on function public.is_fssai_verified(uuid) to anon, authenticated, service_role;

drop function if exists public.get_marketplace_directory();

create function public.get_marketplace_directory()
returns table (
  id uuid,
  slug text,
  plan text,
  config jsonb,
  taking_orders boolean,
  products jsonb,
  fssai_verified boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    s.id,
    s.slug,
    s.plan,
    s.config,
    coalesce(ss.taking_orders, true) as taking_orders,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object('product_id', p.product_id, 'details', p.details)
          order by p.sort
        )
        from public.products p
        where p.shop_id = s.id and p.active
      ),
      '[]'::jsonb
    ) as products,
    true as fssai_verified
  from public.shops s
  left join public.shop_settings ss on ss.shop_id = s.id
  where s.active
    and public.is_fssai_verified(s.id)
    and (
      case
        when jsonb_typeof(s.config->'listedInDirectory') = 'boolean'
          then (s.config->>'listedInDirectory')::boolean
        else true
      end
    )
  order by s.created_at desc;
$$;

revoke execute on function public.get_marketplace_directory() from public;
grant execute on function public.get_marketplace_directory() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- Settings changes a baker makes from the browser
-- ---------------------------------------------------------------------------------------------
create table if not exists public.shop_change_log (
  id bigint generated always as identity primary key,
  shop_id uuid not null references public.shops on delete cascade,
  field text not null check (field in ('upiId', 'upiName', 'whatsapp')),
  old_value text,
  new_value text,
  changed_by uuid,
  changed_at timestamptz not null default now()
);

create index if not exists shop_change_log_shop_idx on public.shop_change_log (shop_id, changed_at desc);

alter table public.shop_change_log enable row level security;

drop policy if exists shop_change_log_staff_read on public.shop_change_log;
create policy shop_change_log_staff_read on public.shop_change_log
  for select to authenticated using (public.is_shop_staff(shop_id));

revoke insert, update, delete, truncate on public.shop_change_log from anon, authenticated;

-- Security definer so it can read other shops' names and write the change log; it only ever
-- changes the row being saved. auth.uid() is set only for a signed-in baker's request, never
-- for the server's service role or for migrations.
create function public.guard_shop_config()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_baker uuid := auth.uid();
  v_field text;
begin
  -- The server (service role) and migrations are trusted; only a baker's own saves are checked.
  if v_baker is null then
    return new;
  end if;

  if jsonb_typeof(new.config) is distinct from 'object'
     or jsonb_typeof(new.config->'name') is distinct from 'string'
     or btrim(new.config->>'name') = '' then
    raise exception 'invalid_shop_config' using errcode = '22023';
  end if;

  -- Only the server sets the Google rating.
  if tg_op = 'UPDATE' then
    new.config := new.config - 'googleRating';
    if old.config ? 'googleRating' then
      new.config := new.config || jsonb_build_object('googleRating', old.config->'googleRating');
    end if;
  else
    new.config := new.config - 'googleRating';
  end if;

  -- No copying another shop's name.
  if (tg_op = 'INSERT' or public.shop_name_key(new.config->>'name') <> public.shop_name_key(old.config->>'name'))
     and exists (
       select 1 from public.shops s
       where s.id <> new.id
         and public.shop_name_key(s.config->>'name') = public.shop_name_key(new.config->>'name')
     ) then
    raise exception 'name_taken' using errcode = 'P0001';
  end if;

  -- Remember changes to where customers pay and message.
  if tg_op = 'UPDATE' then
    foreach v_field in array array['upiId', 'upiName', 'whatsapp'] loop
      if (old.config->>v_field) is distinct from (new.config->>v_field) then
        insert into public.shop_change_log (shop_id, field, old_value, new_value, changed_by)
        values (new.id, v_field, old.config->>v_field, new.config->>v_field, v_baker);
      end if;
    end loop;
  end if;

  return new;
end;
$$;

revoke execute on function public.guard_shop_config() from public, anon, authenticated;

drop trigger if exists shops_guard_config on public.shops;
create trigger shops_guard_config
  before insert or update of config on public.shops
  for each row execute function public.guard_shop_config();

-- Sign-up (service role) refuses a copied name too.
create or replace function public.create_shop_for_owner(p_user_id uuid, p_slug text, p_config jsonb, p_copy jsonb, p_products jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop_id uuid;
  v_item jsonb;
begin
  if exists (select 1 from public.staff where user_id = p_user_id) then
    raise exception 'already_has_shop' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.shops where slug = p_slug) then
    raise exception 'slug_taken' using errcode = 'P0001';
  end if;
  if public.shop_name_key(p_config->>'name') <> '' and exists (
    select 1 from public.shops
    where public.shop_name_key(config->>'name') = public.shop_name_key(p_config->>'name')
  ) then
    raise exception 'name_taken' using errcode = 'P0001';
  end if;

  begin
    insert into public.shops (slug, plan, config, copy, active)
    values (p_slug, 'free', p_config, p_copy, true)
    returning id into v_shop_id;
  exception when unique_violation then
    raise exception 'slug_taken' using errcode = 'P0001';
  end;

  insert into public.staff (shop_id, user_id, role) values (v_shop_id, p_user_id, 'owner');
  insert into public.shop_settings (shop_id) values (v_shop_id);

  for v_item in select value from jsonb_array_elements(coalesce(p_products, '[]'::jsonb)) loop
    insert into public.products (shop_id, product_id, details, active, sort)
    values (
      v_shop_id,
      v_item->>'product_id',
      v_item->'details',
      coalesce((v_item->>'active')::boolean, true),
      coalesce((v_item->>'sort')::int, 0)
    );
  end loop;

  return v_shop_id;
end;
$$;

revoke execute on function public.create_shop_for_owner(uuid, text, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_shop_for_owner(uuid, text, jsonb, jsonb, jsonb) to service_role;

-- ---------------------------------------------------------------------------------------------
-- Blocked customer numbers
-- ---------------------------------------------------------------------------------------------
create table if not exists public.blocked_customers (
  shop_id uuid not null references public.shops on delete cascade,
  -- The same 10-digit Indian number the order form keeps.
  phone text not null check (phone ~ '^[0-9]{10,15}$'),
  created_at timestamptz not null default now(),
  primary key (shop_id, phone)
);

alter table public.blocked_customers enable row level security;

drop policy if exists blocked_customers_staff_read on public.blocked_customers;
create policy blocked_customers_staff_read on public.blocked_customers
  for select to authenticated using (public.is_shop_staff(shop_id));
drop policy if exists blocked_customers_staff_insert on public.blocked_customers;
create policy blocked_customers_staff_insert on public.blocked_customers
  for insert to authenticated with check (public.is_shop_staff(shop_id));
drop policy if exists blocked_customers_staff_delete on public.blocked_customers;
create policy blocked_customers_staff_delete on public.blocked_customers
  for delete to authenticated using (public.is_shop_staff(shop_id));

revoke all on public.blocked_customers from anon;
revoke update, truncate on public.blocked_customers from authenticated;

-- ---------------------------------------------------------------------------------------------
-- Customer photos nobody used
-- ---------------------------------------------------------------------------------------------
do $do$
begin
  if to_regclass('storage.objects') is not null then
    execute $fn$
      create or replace function public.list_stale_reference_photos(p_limit int default 200)
      returns table (name text)
      language sql
      stable
      security definer
      set search_path = ''
      as $body$
        select o.name
        from storage.objects o
        where o.bucket_id = 'photos'
          and o.name like 'shops/%/reference/%'
          and o.created_at < now() - interval '1 day'
          and not exists (
            select 1 from public.orders r
            where strpos(r.details::text, o.name) > 0
          )
          and not exists (
            select 1 from public.enquiries e
            where strpos(e.details::text, o.name) > 0
          )
        order by o.created_at
        limit greatest(1, least(coalesce(p_limit, 200), 1000));
      $body$;
    $fn$;
    execute 'revoke execute on function public.list_stale_reference_photos(int) from public, anon, authenticated';
    execute 'grant execute on function public.list_stale_reference_photos(int) to service_role';
  end if;
end;
$do$;

-- ---------------------------------------------------------------------------------------------
-- Browser roles keep only what the website uses
-- ---------------------------------------------------------------------------------------------
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
