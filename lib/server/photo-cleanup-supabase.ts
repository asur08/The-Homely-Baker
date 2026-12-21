import 'server-only';
import { PHOTO_BUCKET } from '@/lib/photos';
import type { PhotoCleanupDeps } from '@/lib/server/photo-cleanup';
import { adminClient } from '@/lib/server/supabase-admin';

export function createPhotoCleanupDeps(): PhotoCleanupDeps {
  const { db } = adminClient();
  return {
    async listStale(limit) {
      const { data, error } = await db.rpc('list_stale_reference_photos', { p_limit: limit });
      if (error) throw new Error(`listStale failed: ${error.message}`);
      return ((data ?? []) as { name: string }[]).map((r) => r.name);
    },
    async remove(paths) {
      const { error } = await db.storage.from(PHOTO_BUCKET).remove(paths);
      if (error) throw new Error(`remove failed: ${error.message}`);
    },
  };
}
