import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';

/** POST /api/shops/<slug>/fssai/upload: a one-time link to upload the certificate privately. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(
    request,
    slug,
    async (_deps, shopSlug, body) => {
      const [{ isStaffOf }, { createFssaiBakerDeps }, { handleFssaiUploadTicket }] = await Promise.all([
        import('@/lib/auth/server'),
        import('@/lib/server/fssai-supabase'),
        import('@/lib/server/fssai'),
      ]);
      return handleFssaiUploadTicket(createFssaiBakerDeps(isStaffOf), shopSlug, body);
    },
    RATE_RULES.fssai,
  );
}
