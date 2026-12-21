import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/photo-cleanup: run daily by Vercel Cron (vercel.json). Deletes customer reference
 * photos older than a day that no order or enquiry uses. Needs `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ code: 'unauthorized' }, { status: 401 });
  }
  if (process.env.NEXT_PUBLIC_DATA_MODE !== 'live') return NextResponse.json({ skipped: 'demo mode' });
  try {
    const [{ runPhotoCleanup }, { createPhotoCleanupDeps }] = await Promise.all([
      import('@/lib/server/photo-cleanup'),
      import('@/lib/server/photo-cleanup-supabase'),
    ]);
    return NextResponse.json(await runPhotoCleanup(createPhotoCleanupDeps()));
  } catch (e) {
    if (e instanceof NotConfiguredError) return NextResponse.json({ code: 'not_configured' }, { status: 503 });
    console.error('[cron] photo clean-up failed', e);
    return NextResponse.json({ code: 'server_error' }, { status: 500 });
  }
}
