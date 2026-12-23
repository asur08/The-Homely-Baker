-- {PLATFORM} 0016: a nightly photo clean-up that stays quick as shops grow (23 Dec 2026 review).
--
--   * list_stale_reference_photos() (0015) searched the text of every order and enquiry of every
--     shop for each old photo, and searched again every night for photos that are in use. Now it
--     looks only at the photo's own shop, only at orders and enquiries made after the photo was
--     uploaded (a reference photo is always uploaded first, at checkout or in the cake form), and
--     only at photos from the last 30 days (the job runs daily, so older ones were already seen).
--   * Indexes on (shop_id, created_at) for orders and enquiries: the kitchen reads both lists
--     newest first, a page at a time, and the clean-up above filters on the same two columns.

create index if not exists orders_shop_created_idx on public.orders (shop_id, created_at);
create index if not exists enquiries_shop_created_idx on public.enquiries (shop_id, created_at);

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
        with candidates as (
          select
            o.name,
            o.created_at,
            -- Paths are shops/<shop id>/reference/<file>; anything else matches no shop.
            case
              when split_part(o.name, '/', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                then split_part(o.name, '/', 2)::uuid
            end as shop_id
          from storage.objects o
          where o.bucket_id = 'photos'
            and o.name like 'shops/%/reference/%'
            and o.created_at < now() - interval '1 day'
            and o.created_at >= now() - interval '30 days'
        )
        select c.name
        from candidates c
        where not exists (
            select 1 from public.orders r
            where r.shop_id = c.shop_id
              and r.created_at >= c.created_at - interval '1 hour'
              and strpos(r.details::text, c.name) > 0
          )
          and not exists (
            select 1 from public.enquiries e
            where e.shop_id = c.shop_id
              and e.created_at >= c.created_at - interval '1 hour'
              and strpos(e.details::text, c.name) > 0
          )
        order by c.created_at
        limit greatest(1, least(coalesce(p_limit, 200), 1000));
      $body$;
    $fn$;
    execute 'revoke execute on function public.list_stale_reference_photos(int) from public, anon, authenticated';
    execute 'grant execute on function public.list_stale_reference_photos(int) to service_role';
  end if;
end;
$do$;
