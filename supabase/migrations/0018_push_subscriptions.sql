-- Phone alerts for new orders even when the kitchen is closed (improvement plan C3).
-- One row per phone or browser that a shop's staff member switched alerts on for. The server
-- (service role) reads them to send a push message when an order or cake enquiry arrives, and
-- deletes rows the push service reports as gone. NOT applied to the live database until Anand says yes.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null,
  endpoint text not null unique check (endpoint like 'https://%' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  created_at timestamptz not null default now()
);

create index push_subscriptions_shop_idx on public.push_subscriptions (shop_id);

alter table public.push_subscriptions enable row level security;

-- Staff may see, add and remove only their own alert subscriptions, for a shop they work at.
create policy push_subscriptions_own_read on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy push_subscriptions_own_insert on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()) and public.is_shop_staff(shop_id));
create policy push_subscriptions_own_delete on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));
