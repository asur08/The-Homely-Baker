import { runAdminRoute } from '@/lib/server/admin-route';

/** POST /api/admin/shops/<shop id>/directory {hidden}: hide a shop from "Find a baker" or show it again (platform admins only). */
export async function POST(request: Request, { params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  return runAdminRoute(request, async (_adminId, body) => {
    const [{ handleDirectoryVisibility }, { createDirectoryVisibilityDeps }] = await Promise.all([
      import('@/lib/server/directory-visibility'),
      import('@/lib/server/directory-visibility-supabase'),
    ]);
    return handleDirectoryVisibility(createDirectoryVisibilityDeps(), shopId, body);
  });
}
