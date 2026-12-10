-- Migration 0006: public slot availability for checkout.
--
-- Customers cannot read orders (RLS), so checkout asks this function how full each slot is.
-- It returns counts only, never order details, and only for active shops.

create function public.get_slot_availability(p_slug text, p_date date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when s.id is null then null else jsonb_build_object(
    'bookedBySlot', coalesce((
      select jsonb_object_agg(c.slot_id, c.n)
      from (
        select o.slot_id, count(*)::int as n
        from public.orders o
        where o.shop_id = s.id
          and o.fulfil_date = p_date
          and o.status <> 'cancelled'
          and o.slot_id is not null
        group by o.slot_id
      ) c
    ), '{}'::jsonb),
    'soldOutProductIds', coalesce((
      select to_jsonb(so.product_ids)
      from public.sold_out so
      where so.shop_id = s.id and so.day = p_date
    ), '[]'::jsonb)
  ) end
  from (select 1) as one
  left join public.shops s on s.slug = p_slug and s.active;
$$;

revoke execute on function public.get_slot_availability(text, date) from public;
grant execute on function public.get_slot_availability(text, date) to anon, authenticated, service_role;
