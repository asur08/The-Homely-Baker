-- {PLATFORM} 0013: FSSAI number checks (step 1: the baker sends, the platform checks by hand).
--
--   * fssai_checks: one row per shop. The baker sends their 14-digit number and certificate
--     through our server (service role); a platform admin checks the number on FSSAI's own
--     FoSCoS lookup and approves it with the name on record and the valid-till date.
--   * Staff may read their own shop's row; nobody writes it except the server (service role),
--     so a baker can never mark their own number as checked.
--   * get_fssai_badge(slug): the only public view. It returns number, name and dates for an
--     approved row whose valid-till date (IST) has not passed, so the badge hides itself.
--   * fssai-certificates bucket: PRIVATE (the certificate shows the baker's home address and
--     photo). No storage policies: only the server reaches it, with one-time signed links.

create table if not exists public.fssai_checks (
  shop_id uuid primary key references public.shops on delete cascade,
  -- 14 digits: licences start with 1, basic registrations with 2.
  fssai_number text not null check (fssai_number ~ '^[12][0-9]{13}$'),
  certificate_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  name_on_record text check (name_on_record is null or length(name_on_record) between 1 and 200),
  valid_till date,
  checked_at timestamptz,
  checked_by uuid,
  reject_reason text check (reject_reason is null or length(reject_reason) between 1 and 300),
  submitted_at timestamptz not null default now(),
  -- Expiry reminders already emailed for the current valid_till (days before: 60, 30, 7).
  reminders_sent int[] not null default '{}',
  constraint fssai_checks_approved_complete check (
    status <> 'approved' or (valid_till is not null and name_on_record is not null and checked_at is not null)
  ),
  constraint fssai_checks_rejected_reason check (status <> 'rejected' or reject_reason is not null)
);

create index if not exists fssai_checks_status_idx on public.fssai_checks (status, submitted_at);

alter table public.fssai_checks enable row level security;

drop policy if exists fssai_checks_staff_read on public.fssai_checks;
create policy fssai_checks_staff_read on public.fssai_checks
  for select to authenticated using (public.is_shop_staff(shop_id));

-- Writes come only from the server's service role (which bypasses RLS).
revoke insert, update, delete, truncate on public.fssai_checks from anon, authenticated;
revoke select on public.fssai_checks from anon;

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
    and c.valid_till >= (now() at time zone 'Asia/Kolkata')::date
  limit 1;
$$;

revoke execute on function public.get_fssai_badge(text) from public;
grant execute on function public.get_fssai_badge(text) to anon, authenticated, service_role;

-- Skipped on a database without Supabase Storage (the PGlite tests stub storage.buckets).
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'fssai-certificates',
      'fssai-certificates',
      false,
      5242880,
      array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
    )
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;
  end if;
end;
$$;
