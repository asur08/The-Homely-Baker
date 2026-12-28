-- 0023: the platform admin can hide a shop from "Find a baker" (28 Dec 2026).
--
-- The owner made a test baker account and does not want it in the public directory. A baker
-- can already take their own shop out (config.listedInDirectory, in Settings), but that is the
-- baker's switch. This is the admin's: a column on shops that only the server (service role)
-- can change, since bakers may update only config, copy and active (0001_core.sql grants).
-- A hidden shop keeps working: its own link, orders and kitchen are untouched. It is only left
-- out of get_marketplace_directory(), which feeds /explore and the sitemap.
--
-- get_marketplace_directory() is the 0015 version with one new condition.

alter table public.shops
  add column if not exists hidden_by_admin boolean not null default false;

comment on column public.shops.hidden_by_admin is
  'Set by a platform admin: leave this shop out of the public "Find a baker" directory.';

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
    and not s.hidden_by_admin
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
