import { NextResponse, type NextRequest } from 'next/server';

// Logging out (security audit, 26 Dec 2026):
//   * POST from our own pages only, so another site can't log a baker out (finding 35);
//   * the phone's order-alert subscription goes with the login (findings 22, 23);
//   * only this device is signed out, not the baker's other phones.

/** True when the request came from one of our own pages (or was typed into the address bar). */
function fromOurSite(request: NextRequest): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin' || site === 'none';
  const origin = request.headers.get('origin');
  if (origin) return origin === new URL(request.url).origin;
  return false;
}

async function signOut(endpoint: string | null) {
  if (process.env.NEXT_PUBLIC_DATA_MODE !== 'live') return;
  const { createServerAuthClient } = await import('@/lib/auth/server');
  const supabase = await createServerAuthClient();
  const { data } = await supabase.auth.getUser();
  if (data.user && endpoint) {
    // Row-level security lets a user delete only their own alert subscriptions.
    await supabase.from('push_subscriptions').delete().eq('user_id', data.user.id).eq('endpoint', endpoint);
  }
  await supabase.auth.signOut({ scope: 'local' });
}

export async function POST(request: NextRequest) {
  if (!fromOurSite(request)) return new NextResponse('Forbidden', { status: 403 });
  let endpoint: string | null = null;
  try {
    const value = (await request.formData()).get('endpoint');
    if (typeof value === 'string' && value.startsWith('https://') && value.length <= 1000) endpoint = value;
  } catch {
    // No form body: just sign out.
  }
  await signOut(endpoint);
  return NextResponse.redirect(new URL('/login', request.url), 303);
}

/** Old links and a typed address still work; a link from another site does not sign anyone out. */
export async function GET(request: NextRequest) {
  if (fromOurSite(request)) await signOut(null);
  return NextResponse.redirect(new URL('/login', request.url));
}
