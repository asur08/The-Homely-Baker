-- Database tidy-ups flagged by Supabase's own checker (improvement plan F4). Harmless today, faster
-- as shops grow. NOT applied to the live database until Anand says yes.

-- Indexes for the two links from enquiries and feedback to an order.
create index if not exists enquiries_shop_order_idx on public.enquiries (shop_id, order_id);
create index if not exists feedback_shop_order_idx on public.feedback (shop_id, order_id);

-- Work out the signed-in user once per query instead of once per row.
drop policy if exists staff_read_own on public.staff;
create policy staff_read_own on public.staff
  for select to authenticated using (user_id = (select auth.uid()));
