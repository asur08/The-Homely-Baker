import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';
import { createAdminDeps } from '@/lib/server/supabase-admin';
import { handleSlugCheck } from '@/lib/server/signup';

/** GET /api/signup/slug?slug=…: is this link name free? */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get('slug');
  try {
    const result = await handleSlugCheck(createAdminDeps(), raw);
    return NextResponse.json(result.body, { status: result.status });
  } catch (e) {
    if (e instanceof NotConfiguredError) {
      return NextResponse.json({ code: 'not_configured', message: 'Sign-up is not set up yet.' }, { status: 503 });
    }
    console.error('[api] GET /api/signup/slug failed', e);
    return NextResponse.json({ code: 'server_error', message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
