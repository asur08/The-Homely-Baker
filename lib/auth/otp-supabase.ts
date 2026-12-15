import type { SupabaseClient } from '@supabase/supabase-js';
import type { LoginTarget, OtpAuth } from '@/lib/auth/otp';

/** The real OtpAuth on Supabase Auth. The browser client keeps the session in cookies. */
export function createSupabaseOtpAuth(supabase: SupabaseClient): OtpAuth {
  const fail = (error: { message: string } | null) => {
    if (error) throw new Error(error.message);
  };
  return {
    async sendCode(t: LoginTarget) {
      const { error } =
        t.kind === 'phone'
          ? await supabase.auth.signInWithOtp({ phone: t.phone })
          : await supabase.auth.signInWithOtp({ email: t.email, options: { shouldCreateUser: true } });
      fail(error);
    },
    async verifyCode(t: LoginTarget, code: string) {
      const { error } =
        t.kind === 'phone'
          ? await supabase.auth.verifyOtp({ phone: t.phone, token: code, type: 'sms' })
          : await supabase.auth.verifyOtp({ email: t.email, token: code, type: 'email' });
      fail(error);
    },
    async myShopSlugs() {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return [];
      const { data, error } = await supabase
        .from('staff')
        .select('shops!inner(slug)')
        .eq('user_id', user.user.id);
      fail(error);
      return (data ?? []).flatMap((row) => {
        const shops = (row as { shops: { slug: string } | { slug: string }[] }).shops;
        return (Array.isArray(shops) ? shops : [shops]).map((s) => s.slug);
      });
    },
  };
}
