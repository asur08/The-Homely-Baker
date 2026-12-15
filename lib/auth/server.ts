import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readLiveEnv } from '@/lib/supabase-env';

// Server-only helpers: a Supabase client bound to this request's session cookies.
// Uses the public anon key, so row-level security still decides what the user may see.

/** A per-request Supabase client that reads (and, in route handlers, refreshes) the session cookies. */
export async function createServerAuthClient(): Promise<SupabaseClient> {
  const { url, anonKey } = readLiveEnv();
  const store = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server components cannot set cookies; middleware keeps the session fresh instead.
        }
      },
    },
  });
}

/** The signed-in user for this request, or null. */
export async function getSessionUser(): Promise<{ id: string; phone?: string; email?: string } | null> {
  const supabase = await createServerAuthClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const { id, phone, email } = data.user;
  return { id, ...(phone ? { phone } : {}), ...(email ? { email } : {}) };
}

/** True when the signed-in user has a staff row for the shop with this slug (checked under RLS). */
export async function isStaffOf(slug: string): Promise<boolean> {
  const supabase = await createServerAuthClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return false;
  const { data, error } = await supabase
    .from('staff')
    .select('shop_id, shops!inner(slug)')
    .eq('user_id', user.user.id)
    .eq('shops.slug', slug)
    .limit(1);
  if (error) return false;
  return (data ?? []).length > 0;
}
