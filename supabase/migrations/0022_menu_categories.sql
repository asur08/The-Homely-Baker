-- 0022: bakers set their own menu categories (27 Dec 2026).
--
-- The kitchen Menu tab now lets a baker add, rename, reorder and delete the categories that
-- show as tabs on their menu. The app checks the list before saving; this migration makes the
-- database refuse a bad list too, since a baker's browser writes shops.config directly (RLS).
--
-- Rules (same as lib/menu-categories.ts): 1 to 12 categories; each id is lower-case letters,
-- digits and dashes (1-40 characters, starting with a letter or digit); each name is 1-40
-- characters after trimming; no two ids and no two names (ignoring case) are the same.
--
-- guard_shop_config() is the 0015 trigger function with one new check added; everything else
-- in it is unchanged. Numbered 0022 because 0021 is taken by the "I've paid" step's branch.

create or replace function public.valid_menu_categories(p jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(p) is distinct from 'array' then false
    when jsonb_array_length(p) not between 1 and 12 then false
    when exists (
      select 1
      from jsonb_array_elements(p) as e(item)
      where jsonb_typeof(e.item) is distinct from 'object'
         or jsonb_typeof(e.item->'id') is distinct from 'string'
         or jsonb_typeof(e.item->'label') is distinct from 'string'
         or (e.item->>'id') !~ '^[a-z0-9][a-z0-9-]{0,39}$'
         or char_length(btrim(e.item->>'label')) not between 1 and 40
    ) then false
    else (
      select count(distinct e.item->>'id') = jsonb_array_length(p)
         and count(distinct lower(btrim(e.item->>'label'))) = jsonb_array_length(p)
      from jsonb_array_elements(p) as e(item)
    )
  end;
$$;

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
