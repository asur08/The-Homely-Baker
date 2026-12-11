import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';
import { checkHealth } from '@/lib/server/health';
import { createAdminDeps } from '@/lib/server/supabase-admin';

// Always check for real: never serve a saved answer.
export const dynamic = 'force-dynamic';

function pingOrNull(): (() => Promise<void>) | null {
  try {
    return createAdminDeps().pingDatabase;
  } catch (e) {
    if (e instanceof NotConfiguredError) return null;
    throw e;
  }
}

async function answer() {
  const live = process.env.NEXT_PUBLIC_DATA_MODE === 'live';
  const result = await checkHealth({
    mode: live ? 'live' : 'demo',
    pingDatabase: live ? pingOrNull() : null,
    now: () => new Date(),
  });
  return { result, headers: { 'Cache-Control': 'no-store' } };
}

/** Uptime monitors call this. 200 = up, 503 = down. */
export async function GET() {
  const { result, headers } = await answer();
  return NextResponse.json(result.body, { status: result.status, headers });
}

/** Some monitors only ask for the headers. */
export async function HEAD() {
  const { result, headers } = await answer();
  return new NextResponse(null, { status: result.status, headers });
}
