import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const AUTH_PATH = /^\/(?:login|signup|explore|admin)(?:\/|$)|^\/api\/admin(?:\/|$)|^\/api\/signup(?:\/|$)|^\/s\/[^/]+\/kitchen(?:\/|$)/;

/** Paths where a baker's login matters, so the session is refreshed there. */
export function needsSessionRefresh(pathname: string): boolean {
  return AUTH_PATH.test(pathname);
}

/** The documented @supabase/ssr middleware pattern: refresh the login and pass fresh cookies on. */
export async function refreshSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}
