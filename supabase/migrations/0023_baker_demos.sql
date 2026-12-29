-- The Homely Baker 0023: sample storefronts for outreach (lib/baker-demos.ts).
--
-- A demo shop (config.demo = true) is made with the baker's real shop name, so that the baker
-- sees "their" shop. Without this change that name would be taken, and the same baker could not
-- sign up under their own name. Both name checks now skip demo shops:
--   * create_shop_for_owner (sign-up): the 0015 function with one new line.
--   * guard_shop_config (a baker renaming their shop): the 0022 function with one new line.
-- Nothing else changes. Demo shops themselves are written only by the service role
-- (scripts/seed-baker-demos.ts), which these checks never stop.

create or replace function public.guard_shop_config()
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

  -- A baker's own menu categories (kitchen Menu tab): 1 to 12, each with a short name and a
  -- simple id. Checked only when the list changes, so other settings saves never trip on it.
  if new.config ? 'categories'
     and (tg_op = 'INSERT' or (new.config->'categories') is distinct from (old.config->'categories'))
     and not public.valid_menu_categories(new.config->'categories') then
    raise exception 'invalid_categories' using errcode = '22023';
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
         and coalesce(s.config->>'demo', '') <> 'true'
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
      and coalesce(config->>'demo', '') <> 'true'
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
