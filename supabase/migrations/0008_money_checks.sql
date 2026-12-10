-- {PLATFORM} 0008: the database itself refuses impossible money and status values, whatever
-- app or phone sends them.
--
--   orders:    status and payment_status from fixed lists; money never negative;
--              deposit never above the total (paid ≤ total is orders_paid_within_total, 0003).
--   enquiries: status from a fixed list; quote and deposit never negative; deposit never
--              above the quote.

alter table public.orders
  add constraint orders_status_check
    check (status in ('new', 'confirmed', 'preparing', 'ready', 'handed', 'cancelled')),
  add constraint orders_payment_status_check
    check (payment_status in ('unpaid', 'deposit_paid', 'paid')),
  add constraint orders_money_not_negative_check
    check (deposit_paise >= 0 and subtotal_paise >= 0
           and delivery_paise >= 0 and total_paise >= 0),
  add constraint orders_deposit_within_total_check check (deposit_paise <= total_paise);

alter table public.enquiries
  add constraint enquiries_status_check
    check (status in ('new', 'quoted', 'won', 'lost')),
  add constraint enquiries_money_not_negative_check
    check (coalesce(quote_paise, 0) >= 0 and coalesce(deposit_paise, 0) >= 0),
  add constraint enquiries_deposit_within_quote_check
    check (deposit_paise is null or quote_paise is null or deposit_paise <= quote_paise);
