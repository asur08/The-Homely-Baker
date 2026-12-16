import { runAdminRoute } from '@/lib/server/admin-route';

/** GET /api/admin/fssai/<shop id>/certificate: a 60-second link to view the private certificate. */
export async function GET(request: Request, { params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  return runAdminRoute(request, async () => {
    const [{ handleCertificateLink }, { createFssaiAdminDeps }] = await Promise.all([
      import('@/lib/server/fssai'),
      import('@/lib/server/fssai-supabase'),
    ]);
    return handleCertificateLink(createFssaiAdminDeps(), shopId);
  });
}
