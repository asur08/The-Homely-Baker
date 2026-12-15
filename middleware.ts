import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const VALID_SLUG = /^[a-z0-9-]+$/i;
const AUTH_PATH = /^\/(login|signup|api\/signup)(\/|$)|^\/s\/[^/]+\/kitchen(\/|$)/;

/** Live mode only: refresh the Supabase session cookies on paths that use the baker's login. */
async function refreshSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  // getUser() talks to Supabase Auth, which refreshes an expiring session.
  await supabase.auth.getUser();
  return response;
}

/**
 * Redirects `?shop=<slug>` query URLs to `/s/<slug>` while leaving direct `/s/[slug]` paths untouched.
 * In live mode it also keeps the baker's login fresh on login, sign-up and kitchen paths.
 */
export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const live = process.env.NEXT_PUBLIC_DATA_MODE === 'live';

  if (live && AUTH_PATH.test(pathname)) {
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
