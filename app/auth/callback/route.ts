import { NextResponse, type NextRequest } from 'next/server';
import { createServerAuthClient } from '@/lib/auth/server';
import { fetchUserShopSlugs } from '@/lib/auth/otp';
import { handleAuthCallback } from '@/lib/auth/callback';

/** GET /auth/callback: completes PKCE OAuth login and routes to kitchen or `/signup`. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = searchParams.get('next');
  const supabase = await createServerAuthClient();

  const target = await handleAuthCallback({
    code,
    next,
    origin,
    exchangeCode: async (authCode) => {
      const { error } = await supabase.auth.exchangeCodeForSession(authCode);
      if (error) throw error;
    },
    getMyShopSlugs: () => fetchUserShopSlugs(supabase),
  });

  return NextResponse.redirect(target);
}
