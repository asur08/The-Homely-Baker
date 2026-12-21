import 'server-only';
import type { SafetyField, ShopChange } from '@/lib/shop-safety';
import type { ShopSafetyDeps } from '@/lib/server/shop-safety';
import { adminClient } from '@/lib/server/supabase-admin';

function fail(what: string, error: { message: string }): never {
  throw new Error(`${what} failed: ${error.message}`);
}

/** Service-role deps for the kitchen's safety route; the route checks staff first. */
export function createShopSafetyDeps(isStaff: (slug: string) => Promise<boolean>): ShopSafetyDeps {
  const { db } = adminClient();
  return {
    isStaff,
    now: () => new Date(),
    async getShopId(slug) {
      const { data, error } = await db.from('shops').select('id').eq('slug', slug).maybeSingle();
      if (error) fail('getShopId', error);
      return (data?.id as string | undefined) ?? null;
    },
    async listBlocked(shopId) {
      const { data, error } = await db
        .from('blocked_customers')
        .select('phone')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false });
      if (error) fail('listBlocked', error);
      return (data ?? []).map((r) => r.phone as string);
    },
    async listChanges(shopId, sinceIso) {
      const { data, error } = await db
        .from('shop_change_log')
        .select('id, field, changed_at')
        .eq('shop_id', shopId)
        .gte('changed_at', sinceIso)
        .order('changed_at', { ascending: false })
        .limit(20);
      if (error) fail('listChanges', error);
      return (data ?? []).map(
        (r): ShopChange => ({ id: r.id as number, field: r.field as SafetyField, changedAt: r.changed_at as string }),
      );
    },
    async setBlocked(shopId, phone, blocked) {
      const table = db.from('blocked_customers');
      const { error } = blocked
        ? await table.upsert({ shop_id: shopId, phone }, { onConflict: 'shop_id,phone', ignoreDuplicates: true })
        : await table.delete().eq('shop_id', shopId).eq('phone', phone);
      if (error) fail('setBlocked', error);
    },
  };
}
