import { NextResponse } from 'next/server';
import { BRAND_NAME } from '@/lib/brand';
import { NotConfiguredError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/fssai-reminders: run daily by Vercel Cron (vercel.json). Vercel sends
 * `Authorization: Bearer <CRON_SECRET>`; anything else gets 401. Emails go out only when
 * RESEND_API_KEY and FSSAI_REMINDER_FROM are set.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ code: 'unauthorized' }, { status: 401 });
  }
  if (process.env.NEXT_PUBLIC_DATA_MODE !== 'live') return NextResponse.json({ skipped: 'demo mode' });
  try {
    const [{ runFssaiReminders }, { createReminderDeps }] = await Promise.all([
      import('@/lib/server/fssai-reminders'),
      import('@/lib/server/fssai-supabase'),
    ]);
    const summary = await runFssaiReminders(createReminderDeps(), BRAND_NAME);
    return NextResponse.json(summary);
  } catch (e) {
    if (e instanceof NotConfiguredError) return NextResponse.json({ code: 'not_configured' }, { status: 503 });
    console.error('[cron] fssai reminders failed', e);
    return NextResponse.json({ code: 'server_error' }, { status: 500 });
  }
}
