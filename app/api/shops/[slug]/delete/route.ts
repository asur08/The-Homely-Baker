import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';
import type { DeleteShopDeps } from '@/lib/server/delete-shop';

async function deleteDeps(): Promise<DeleteShopDeps> {
  const [{ getSessionUser }, { adminClient }, { PHOTO_BUCKET }, { FSSAI_CERTIFICATE_BUCKET }] = await Promise.all([
    import('@/lib/auth/server'),
    import('@/lib/server/supabase-admin'),
    import('@/lib/photos'),
    import('@/lib/fssai'),
  ]);
  const { db } = adminClient();
  /** Lists every file under a folder, going into sub-folders (shops/<id>/<kind>/<file>). */
  async function filesUnder(bucket: string, folder: string): Promise<string[]> {
    const { data, error } = await db.storage.from(bucket).list(folder, { limit: 1000 });
    if (error) throw new Error(`list ${bucket} failed: ${error.message}`);
    const paths: string[] = [];
    for (const item of data ?? []) {
      if (item.id) paths.push(`${folder}/${item.name}`);
      else paths.push(...(await filesUnder(bucket, `${folder}/${item.name}`)));
    }
    return paths;
  }
  return {
    userId: async () => (await getSessionUser())?.id ?? null,
    async ownedShopId(slug, userId) {
      const { data: shop, error } = await db.from('shops').select('id').eq('slug', slug).maybeSingle();
      if (error) throw new Error(`shop lookup failed: ${error.message}`);
      if (!shop) return null;
      const { data: staff, error: staffError } = await db
        .from('staff')
        .select('role')
        .eq('shop_id', shop.id)
        .eq('user_id', userId)
        .maybeSingle();
      if (staffError) throw new Error(`staff lookup failed: ${staffError.message}`);
      return staff?.role === 'owner' ? (shop.id as string) : null;
    },
    async deleteShopRow(shopId) {
      const { error } = await db.from('shops').delete().eq('id', shopId);
      if (error) throw new Error(`delete shop failed: ${error.message}`);
    },
    async removeFiles(shopId) {
      for (const bucket of [PHOTO_BUCKET, FSSAI_CERTIFICATE_BUCKET]) {
        const paths = await filesUnder(bucket, `shops/${shopId}`);
        for (let i = 0; i < paths.length; i += 100) {
          const { error } = await db.storage.from(bucket).remove(paths.slice(i, i + 100));
          if (error) throw new Error(`remove ${bucket} failed: ${error.message}`);
        }
      }
    },
  };
}

/** POST /api/shops/<slug>/delete: { confirmSlug } deletes the shop for good (owner only). */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(
    request,
    slug,
    async (_deps, shopSlug, body) => {
      const { handleDeleteShop } = await import('@/lib/server/delete-shop');
      return handleDeleteShop(await deleteDeps(), shopSlug, body);
    },
    RATE_RULES.safety,
  );
}
