import 'server-only';
import type { DirectoryVisibilityDeps } from '@/lib/server/directory-visibility';
import { fail } from '@/lib/server/fssai-rows';
import { adminClient } from '@/lib/server/supabase-admin';

/** Writes shops.hidden_by_admin with the service-role key (bakers cannot change that column). */
export function createDirectoryVisibilityDeps(): DirectoryVisibilityDeps {
  const { db } = adminClient();
  return {
    async setHiddenByAdmin(shopId, hidden) {
      const { data, error } = await db.from('shops').update({ hidden_by_admin: hidden }).eq('id', shopId).select('id');
      if (error) fail('setHiddenByAdmin', error);
      return (data ?? []).length > 0;
    },
  };
}
