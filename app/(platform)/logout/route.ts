import { NextResponse, type NextRequest } from 'next/server';

/** Signs the baker out (live mode) and sends them to the login page. */
export async function GET(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_DATA_MODE === 'live') {
    const { createServerAuthClient } = await import('@/lib/auth/server');
    const supabase = await createServerAuthClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL('/login', request.url));
}
