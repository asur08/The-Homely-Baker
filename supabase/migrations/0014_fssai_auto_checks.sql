-- {PLATFORM} 0014: automatic FSSAI checks (step 2).
--
--   * A check service looks the number up on FSSAI's record. A match (active, name and area fit)
--     is approved on the spot (check_source 'auto'); anything else waits for the admin with
--     review_reason and the record (auto_record) to compare.
--   * New status 'checking': the service didn't answer yet; next_check_at says when to try again.
--   * Approved numbers are rechecked every 90 days (next_check_at).
--   * valid_till may be empty on an approved number: registrations issued from April 2026 never
--     end, and some services don't return a date. The badge then shows without "Valid till".
--   * The certificate becomes optional (extra proof), and the baker's consent time is kept.
-- Writes still come only from the server's service role; staff read their own row, as in 0013.

alter table public.fssai_checks drop constraint if exists fssai_checks_status_check;
alter table public.fssai_checks
  add constraint fssai_checks_status_check check (status in ('pending', 'checking', 'approved', 'rejected'));

alter table public.fssai_checks drop constraint if exists fssai_checks_approved_complete;
alter table public.fssai_checks
  add constraint fssai_checks_approved_complete check (
    status <> 'approved' or (name_on_record is not null and checked_at is not null)
  );

alter table public.fssai_checks
  add column if not exists check_source text check (check_source is null or check_source in ('manual', 'auto')),
  add column if not exists pin_code text check (pin_code is null or pin_code ~ '^[1-9][0-9]{5}$'),
  add column if not exists consent_at timestamptz,
  add column if not exists auto_provider text check (auto_provider is null or length(auto_provider) <= 40),
  add column if not exists auto_outcome text
    check (auto_outcome is null or auto_outcome in ('match', 'mismatch', 'not_found', 'error')),
  -- What the service returned (name, address, PIN, state, status): for the admin to compare.
  add column if not exists auto_record jsonb,
  add column if not exists review_reason text check (review_reason is null or length(review_reason) <= 600),
  add column if not exists auto_attempts int not null default 0 check (auto_attempts >= 0),
  add column if not exists next_check_at timestamptz;

-- Numbers approved by hand before this step count as manual approvals.
update public.fssai_checks set check_source = 'manual' where status = 'approved' and check_source is null;

create index if not exists fssai_checks_next_check_idx
  on public.fssai_checks (next_check_at)
  where status in ('checking', 'approved');

create or replace function public.get_fssai_badge(p_slug text)
returns table (
  fssai_number text,
  name_on_record text,
  valid_till date,
  checked_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.fssai_number, c.name_on_record, c.valid_till, c.checked_at
  from public.fssai_checks c
  join public.shops s on s.id = c.shop_id
  where s.slug = p_slug
    and s.active
    and c.status = 'approved'
    and (c.valid_till is null or c.valid_till >= (now() at time zone 'Asia/Kolkata')::date)
  limit 1;
$$;

revoke execute on function public.get_fssai_badge(text) from public;
grant execute on function public.get_fssai_badge(text) to anon, authenticated, service_role;
