import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';
import { handleSlugCheck } from '@/lib/server/signup';
import { createAdminDeps } from '@/lib/server/supabase-admin';

/** GET /api/signup/slug?slug=… → { slug, available, problem } for the wizard's live check. */
export async function GET(request: Request) {
  let deps: ReturnType<typeof createAdminDeps>;
  try {
    deps = createAdminDeps();
  } catch (e) {
    if (!(e instanceof NotConfiguredError)) throw e;
    return NextResponse.json({ code: 'not_configured', message: 'Sign-up is not set up yet.' }, { status: 503 });
  }
  try {
    const result = await handleSlugCheck(deps, new URL(request.url).searchParams.get('slug'));
    return NextResponse.json(result.body, { status: result.status });
  } catch (e) {
    console.error('[api] GET /api/signup/slug failed', e);
    return NextResponse.json({ code: 'server_error', message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
