-- {PLATFORM} 0007: rate limits, so one address (or one flood at one shop) can't swamp a baker
-- with fake orders. Counted in fixed time windows inside Postgres: no extra service needed.
--
--   * rate_limits holds one row per key and window. Keys carry a hash, never a raw IP address.
--   * hit_rate_limit(key, limit, window_seconds) counts one hit and returns true while the
--     key is still within its limit for the current window.
--   * Only the service role (our own API routes) may call it; nobody may read the table.

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz;
  v_hits int;
begin
  if p_key is null or length(p_key) = 0 or length(p_key) > 200
     or p_limit is null or p_limit < 1
     or p_window_seconds is null or p_window_seconds < 1 then
    raise exception 'invalid_rate_limit' using errcode = 'P0001';
  end if;

  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Tidy up: this key's finished windows now, everyone's day-old rows now and then.
  delete from public.rate_limits where key = p_key and window_start < v_window;
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_limit;
end;
$$;

revoke execute on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, int, int) to service_role;
