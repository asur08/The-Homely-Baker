import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';
import type { HandlerResult } from '@/lib/server/handler-utils';
import { createAdminDeps } from '@/lib/server/supabase-admin';

type Deps = ReturnType<typeof createAdminDeps>;

/**
 * Shared body of the POST route files: parse JSON (400 if invalid), build the service-role
 * deps (503 if Supabase is not configured), run the handler and return its JSON result.
 */
export async function runJsonRoute(
  request: Request,
  slug: string,
  handler: (deps: Deps, slug: string, body: unknown) => Promise<HandlerResult>,
): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ code: 'bad_request', message: 'Request body must be valid JSON.' }, { status: 400 });
  }

  let deps: Deps;
  try {
    deps = createAdminDeps();
  } catch (e) {
    if (!(e instanceof NotConfiguredError)) throw e;
    return NextResponse.json(
      { code: 'not_configured', message: 'Online ordering is not set up yet.' },
      { status: 503 },
    );
  }

  try {
    const result = await handler(deps, slug, body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (e) {
    console.error(`[api] ${request.method} ${new URL(request.url).pathname} failed`, e);
    return NextResponse.json(
      { code: 'server_error', message: 'Something went wrong. Please try again.' },
      { status: 500 },
    );
  }
}
