import type { SupabaseClient } from '@supabase/supabase-js';
import { safeNextPath } from '@/lib/auth/access';
import { normalizeIndianPhone } from '@/lib/phone';

export type LoginTarget = { kind: 'phone'; phone: string } | { kind: 'email'; email: string };

/** Phone codes need a paid SMS sender registered in India; hidden until that is set up. */
export const PHONE_LOGIN_ENABLED = false;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads what the baker typed as an Indian mobile (`+91` + 10 digits) or an email address. */
export function parseLoginTarget(raw: string): LoginTarget | null {
  const text = raw.trim();
  if (text.includes('@')) {
    const email = text.toLowerCase();
    return EMAIL.test(email) ? { kind: 'email', email } : null;
  }
  const local = normalizeIndianPhone(text);
  return /^[6-9]\d{9}$/.test(local) ? { kind: 'phone', phone: `+91${local}` } : null;
}

/** Triggers Supabase PKCE Google OAuth and sends the user back through `/auth/callback`. */
export async function signInWithGoogle(supabase: SupabaseClient, next: string | null): Promise<void> {
  const safeNext = safeNextPath(next);
  const redirectTo = `${window.location.origin}/auth/callback${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ''}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) throw error;
}

/** Reads the signed-in user's shop slugs from `staff` (works in browser and server clients). */
export async function fetchUserShopSlugs(supabase: SupabaseClient): Promise<string[]> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data, error } = await supabase.from('staff').select('shops!inner(slug)').eq('user_id', auth.user.id);
  if (error) throw error;
  return (data ?? []).flatMap((row) => {
    const shops = (row as { shops: { slug: string } | { slug: string }[] }).shops;
    return Array.isArray(shops) ? shops.map((s) => s.slug) : [shops.slug];
  });
}

/** The login steps the login form needs; faked in tests. */
export interface OtpAuth {
  sendCode(t: LoginTarget): Promise<void>;
  verifyCode(t: LoginTarget, code: string): Promise<void>;
  myShopSlugs(): Promise<string[]>;
  signInWithGoogle?(next: string | null): Promise<void>;
}

/** OtpAuth backed by Supabase Auth on the signed-in browser client. */
export function createSupabaseOtpAuth(supabase: SupabaseClient): OtpAuth {
  return {
    async sendCode(t) {
      const { error } =
        t.kind === 'phone'
          ? await supabase.auth.signInWithOtp({ phone: t.phone })
          : await supabase.auth.signInWithOtp({
              email: t.email,
              // The code is the main way in; the link in the same email lands on the callback as a backup.
              options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/auth/callback` },
            });
      if (error) throw error;
    },
    async verifyCode(t, code) {
      const { error } =
        t.kind === 'phone'
          ? await supabase.auth.verifyOtp({ phone: t.phone, token: code, type: 'sms' })
          : await supabase.auth.verifyOtp({ email: t.email, token: code, type: 'email' });
      if (error) throw error;
    },
    myShopSlugs: () => fetchUserShopSlugs(supabase),
    signInWithGoogle: (next) => signInWithGoogle(supabase, next),
  };
}
