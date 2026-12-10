import { NextResponse, type NextRequest } from 'next/server';
import { needsSessionRefresh, refreshSession } from '@/lib/auth/middleware-session';

const VALID_SLUG = /^[a-z0-9-]+$/i;

/**
 * In live mode, keeps the baker's login fresh on login, sign-up and kitchen paths.
 * Redirects `?shop=<slug>` query URLs to `/s/<slug>` while leaving direct `/s/[slug]` paths untouched.
 */
export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (process.env.NEXT_PUBLIC_DATA_MODE === 'live' && needsSessionRefresh(pathname)) {
    return refreshSession(request);
  }

  if (pathname.startsWith('/s/')) {
    return NextResponse.next();
  }

  const shopParam = searchParams.get('shop')?.trim();
  if (shopParam && VALID_SLUG.test(shopParam)) {
    const target = request.nextUrl.clone();
    target.pathname = `/s/${shopParam}`;
    target.searchParams.delete('shop');
    return NextResponse.redirect(target);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
