'use client';

import type { OtpAuth } from '@/lib/auth/otp';
import { LoginForm } from '@/components/auth/LoginForm';

// Supabase is loaded on first use, so demo-mode bundles never include it.
const loadAuth = async (): Promise<OtpAuth> => {
  const [{ getSupabaseClient }, { createSupabaseOtpAuth }] = await Promise.all([
    import('@/lib/supabase-client'),
    import('@/lib/auth/otp-supabase'),
  ]);
  return createSupabaseOtpAuth(getSupabaseClient());
};

const liveAuth: OtpAuth = {
  sendCode: async (t) => (await loadAuth()).sendCode(t),
  verifyCode: async (t, code) => (await loadAuth()).verifyCode(t, code),
  myShopSlugs: async () => (await loadAuth()).myShopSlugs(),
};

/** LoginForm wired to the real Supabase Auth (live mode only). */
export function LiveLogin({ next }: { next: string | null }) {
  return <LoginForm auth={liveAuth} next={next} />;
}
