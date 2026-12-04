import { NextResponse, type NextRequest } from 'next/server';

const VALID_SLUG = /^[a-z0-9-]+$/i;

/**
 * Redirects `?shop=<slug>` query URLs to `/s/<slug>` while leaving direct `/s/[slug]` paths untouched.
 */
export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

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
