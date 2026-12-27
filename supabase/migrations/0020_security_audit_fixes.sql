-- Migration 0020: fixes from the 26 Dec 2026 security audit. NOT applied to the live database
-- yet: Anand applies it (or says yes to it being applied) after the GitHub pause ends.
--
--   1. A login made with a password never counts as shop staff. The site only offers Google and
--      emailed codes, so a password account can only come from someone calling Supabase's
--      sign-up API directly, for example to pre-create a baker's account (audit findings 3, 4).
--   2. Shop names are compared in every script, with common lookalike letters folded, so a copy
--      written in Cyrillic or all in Malayalam is caught too (audit finding 34).

-- ---------------------------------------------------------------------------------------------
-- 1. Password logins are not staff
-- ---------------------------------------------------------------------------------------------

-- True when the caller's login token says a password was used (Supabase puts the sign-in
-- methods in the token's "amr" list: "otp" for emailed codes, "oauth" for Google).
create or replace function public.session_used_password()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (
      select bool_or(entry->>'method' = 'password')
      from jsonb_array_elements(
        case when jsonb_typeof(auth.jwt()->'amr') = 'array' then auth.jwt()->'amr' else '[]'::jsonb end
      ) as entry
    ),
    false
  );
$$;

revoke execute on function public.session_used_password() from public;
grant execute on function public.session_used_password() to anon, authenticated, service_role;

create or replace function public.is_shop_staff(p_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not public.session_used_password()
    and exists (
      select 1 from public.staff s
      where s.shop_id = p_shop_id and s.user_id = auth.uid()
    );
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. Shop names compared in every script
-- ---------------------------------------------------------------------------------------------

-- NFKC folds width and compatibility forms; translate() maps Cyrillic and Greek letters that
-- look like Latin ones; then spaces and punctuation go. Letters of every script stay.
create or replace function public.shop_name_key(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    translate(
      lower(normalize(coalesce(p_name, ''), NFKC)),
      'аеорсухіјѕкмтнвԁһɡαεορτυνικχАЕОРСУХІЈЅКМТНВ',
      'aeopcyxijskmthbdhgaeoptuvikxaeopcyxijskmthb'
    ),
    '[[:space:][:punct:]’‘“”«»·•–—]',
    '',
    'g'
  );
$$;
