import { NextResponse, type NextRequest } from 'next/server';
import { resolveHostRoute } from '@/lib/host-routing';
import { needsSessionRefresh, refreshSession } from '@/lib/auth/middleware-session';

const VALID_SLUG = /^[a-z0-9-]+$/i;

/**
 * Serves personal shop links (<slug>.<root>, see lib/host-routing.ts) when NEXT_PUBLIC_ROOT_DOMAIN is set.
 * In live mode, keeps the baker's login fresh on login, sign-up and kitchen paths.
 * Redirects `?shop=<slug>` query URLs to `/s/<slug>` while leaving direct `/s/[slug]` paths untouched.
 */
export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  const route = resolveHostRoute({
    host: request.headers.get('host') ?? request.nextUrl.host,
    pathname,
    search: request.nextUrl.search,
    rootDomain: process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim() || null,
    protocol: request.nextUrl.protocol,
  });
  if (route.kind === 'redirect') return NextResponse.redirect(route.url);
  if (route.kind === 'rewrite') {
    const target = request.nextUrl.clone();
    target.pathname = route.pathname;
    return NextResponse.rewrite(target);
  }

  if (process.env.NEXT_PUBLIC_DATA_MODE === 'live' && needsSessionRefresh(pathname)) {
    return refreshSession(request);
  }

  // /signup?shop=<name> carries the name typed in the landing page's "Claim my link" box.
  if (pathname.startsWith('/s/') || pathname === '/signup') {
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
