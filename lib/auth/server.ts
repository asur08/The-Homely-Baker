// Server only: reads request cookies through next/headers.
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readLiveEnv } from '@/lib/supabase-env';
import { usedPasswordLogin } from '@/lib/auth/login-method';

const perRequest = typeof cache === 'function' ? cache : <T extends (...args: never[]) => unknown>(fn: T): T => fn;

/** A Supabase client bound to this request's login cookies. Server components and routes only. */
export const createServerAuthClient = perRequest(async (): Promise<SupabaseClient> => {
  const { url, anonKey } = readLiveEnv();
  const store = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server components cannot set cookies; middleware keeps the session fresh instead.
        }
      },
    },
  });
});

/**
 * True when this request's login was made with a password. The token was just checked by
 * getUser(); this only reads which sign-in method it lists.
 */
export async function sessionUsedPassword(supabase: SupabaseClient): Promise<boolean> {
  if (typeof supabase.auth.getSession !== 'function') return false;
  const { data } = await supabase.auth.getSession();
  return usedPasswordLogin(data.session?.access_token);
}

/** The signed-in user, checked with Supabase (not just read from the cookie), or null. */
export const getSessionUser = perRequest(async (): Promise<{ id: string; phone?: string; email?: string } | null> => {
  const supabase = await createServerAuthClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  if (await sessionUsedPassword(supabase)) return null;
  const { id, phone, email } = data.user;
  return { id, phone: phone || undefined, email: email || undefined };
});

/** True when the signed-in user has a staff row for the shop with this slug (read under RLS). */
export async function isStaffOf(slug: string): Promise<boolean> {
  const user = await getSessionUser(); // null for a password login too
  if (!user) return false;
  const supabase = await createServerAuthClient();
  const { data, error } = await supabase
    .from('staff')
    .select('shop_id, shops!inner(slug)')
    .eq('user_id', user.id)
    .eq('shops.slug', slug)
    .limit(1);
  return !error && (data?.length ?? 0) > 0;
}
