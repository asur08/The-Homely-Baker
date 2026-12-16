import { runAdminRoute } from '@/lib/server/admin-route';

/** POST /api/admin/fssai/<shop id>: approve or send back a shop's FSSAI number (platform admins only). */
export async function POST(request: Request, { params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  return runAdminRoute(request, async (adminId, body) => {
    const [{ handleFssaiDecision }, { createFssaiAdminDeps }] = await Promise.all([
      import('@/lib/server/fssai'),
      import('@/lib/server/fssai-supabase'),
    ]);
    return handleFssaiDecision(createFssaiAdminDeps(), adminId, shopId, body);
  });
}
