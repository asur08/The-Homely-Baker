import 'server-only';
import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';
import type { HandlerResult } from '@/lib/server/handler-utils';
import { readCappedText } from '@/lib/server/json-route';

/**
 * Shared body of the platform-admin routes: live mode only, the caller must be a platform admin
 * (PLATFORM_ADMIN_EMAILS), JSON in and out. 404 for everyone else, so the routes stay unlisted.
 */
export async function runAdminRoute(
  request: Request,
  handler: (adminId: string, body: unknown) => Promise<HandlerResult>,
): Promise<NextResponse> {
  const notFound = () => NextResponse.json({ code: 'not_found' }, { status: 404 });
  if (process.env.NEXT_PUBLIC_DATA_MODE !== 'live') return notFound();
  try {
    const { getPlatformAdmin } = await import('@/lib/auth/platform-admin');
    const admin = await getPlatformAdmin();
    if (!admin) return notFound();
    let body: unknown = null;
    if (request.method !== 'GET') {
      const text = await readCappedText(request);
      if (text === null) return NextResponse.json({ code: 'too_large' }, { status: 413 });
      try {
        body = JSON.parse(text);
      } catch {
        return NextResponse.json({ code: 'bad_request', message: 'Request body must be valid JSON.' }, { status: 400 });
      }
    }
    const result = await handler(admin.id, body);
    return NextResponse.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    if (e instanceof NotConfiguredError) return NextResponse.json({ code: 'not_configured' }, { status: 503 });
    console.error(`[api] ${request.method} ${new URL(request.url).pathname} failed`, e);
    return NextResponse.json({ code: 'server_error', message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
