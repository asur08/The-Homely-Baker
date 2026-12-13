-- {PLATFORM} 0011: public Kochi baker discovery directory for `/explore`.
--
--   * get_marketplace_directory(): security-invoker RPC returning active, directory-listed shops
--     together with `taking_orders` and active product summaries in one query. Never reads
--     orders, enquiries, expenses, product_costs, or staff.

create index if not exists shops_active_directory_idx
  on public.shops (created_at desc)
  where active and coalesce((config->>'listedInDirectory')::boolean, true);

create function public.get_marketplace_directory()
returns table (
  id uuid,
  slug text,
  plan text,
  config jsonb,
  taking_orders boolean,
  products jsonb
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
    ) as products
  from public.shops s
  left join public.shop_settings ss on ss.shop_id = s.id
  where s.active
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
