import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/fssai-checks: run daily by Vercel Cron (vercel.json). Tries again the numbers the
 * check service couldn't answer, sends ones stuck for a day to the admin, and rechecks approved
 * numbers every 90 days. Same `Authorization: Bearer <CRON_SECRET>` rule as the reminders job.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ code: 'unauthorized' }, { status: 401 });
  }
  if (process.env.NEXT_PUBLIC_DATA_MODE !== 'live') return NextResponse.json({ skipped: 'demo mode' });
  try {
    const [{ runDueChecks }, { createDueCheckDeps }] = await Promise.all([
      import('@/lib/server/fssai-auto'),
      import('@/lib/server/fssai-auto-supabase'),
    ]);
    return NextResponse.json(await runDueChecks(createDueCheckDeps()));
  } catch (e) {
    if (e instanceof NotConfiguredError) return NextResponse.json({ code: 'not_configured' }, { status: 503 });
    console.error('[cron] fssai checks failed', e);
    return NextResponse.json({ code: 'server_error' }, { status: 500 });
  }
}
