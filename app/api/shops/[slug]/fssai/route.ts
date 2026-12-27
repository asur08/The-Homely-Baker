import { NextResponse } from 'next/server';
import { NotConfiguredError } from '@/lib/server/errors';
import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';

async function bakerDeps() {
  const [{ isStaffOf }, { createFssaiBakerDeps }] = await Promise.all([
    import('@/lib/auth/server'),
    import('@/lib/server/fssai-supabase'),
  ]);
  return createFssaiBakerDeps(isStaffOf);
}

/** GET /api/shops/<slug>/fssai: the shop's own FSSAI check (shop staff only). */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const { handleFssaiStatus } = await import('@/lib/server/fssai');
    const result = await handleFssaiStatus(await bakerDeps(), slug);
    return NextResponse.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    if (e instanceof NotConfiguredError) {
      return NextResponse.json({ code: 'not_configured', message: 'FSSAI checks are not set up yet.' }, { status: 503 });
    }
    console.error('[api] GET fssai failed', e);
    return NextResponse.json({ code: 'server_error', message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

/** POST /api/shops/<slug>/fssai: send the number and the uploaded certificate for checking. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(
    request,
    slug,
    async (_deps, shopSlug, body) => {
      const { handleFssaiSubmit } = await import('@/lib/server/fssai');
      return handleFssaiSubmit(await bakerDeps(), shopSlug, body);
    },
    RATE_RULES.fssai,
    {
      // The shop's daily limit on paid lookups counts only the shop's own staff (audit finding 30).
      countForShop: async (_body, shopSlug) => (await import('@/lib/auth/server')).isStaffOf(shopSlug),
    },
  );
}
