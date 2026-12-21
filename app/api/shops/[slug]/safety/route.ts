import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';
import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';

async function safetyDeps() {
  const [{ isStaffOf }, { createShopSafetyDeps }] = await Promise.all([
    import('@/lib/auth/server'),
    import('@/lib/server/shop-safety-supabase'),
  ]);
  return createShopSafetyDeps(isStaffOf);
}

/** GET /api/shops/<slug>/safety: blocked numbers and this week's payment-detail changes (staff only). */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const { handleSafetyStatus } = await import('@/lib/server/shop-safety');
    const result = await handleSafetyStatus(await safetyDeps(), slug);
    return NextResponse.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    if (e instanceof NotConfiguredError) return NextResponse.json({ code: 'not_configured' }, { status: 503 });
    console.error('[api] GET safety failed', e);
    return NextResponse.json({ code: 'server_error', message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

/** POST /api/shops/<slug>/safety: { phone, blocked } blocks or unblocks one customer number. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(
    request,
    slug,
    async (_deps, shopSlug, body) => {
      const { handleBlockNumber } = await import('@/lib/server/shop-safety');
      return handleBlockNumber(await safetyDeps(), shopSlug, body);
    },
    RATE_RULES.safety,
  );
}
