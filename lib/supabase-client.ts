import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createBrowserClient } from '@supabase/ssr';
import { readLiveEnv } from '@/lib/supabase-env';

// Browser/server client on the public anon key. Row-level security does all the protecting.
// Never read SUPABASE_SERVICE_ROLE_KEY here: that key lives only in lib/server/supabase-admin.ts.

let client: SupabaseClient | null = null;

/** The shared anon Supabase client. Throws if the public Supabase env vars are unset. */
export function getSupabaseClient(): SupabaseClient {
  if (client) return client;
  const { url, anonKey } = readLiveEnv();
  const onServer = typeof window === 'undefined';
  client = onServer
    ? // The server copy is shared by all requests, so it must never hold a signed-in session.
      createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
    : // In the browser the login lives in cookies, so server pages and middleware can read it too.
      createBrowserClient(url, anonKey);
  return client;
}
