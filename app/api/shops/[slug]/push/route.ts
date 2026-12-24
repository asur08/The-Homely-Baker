import { runJsonRoute } from '@/lib/server/json-route';
import { RATE_RULES } from '@/lib/server/rate-limit';
import type { PushSubscriptionDeps } from '@/lib/server/push-subscriptions';

async function pushDeps(): Promise<PushSubscriptionDeps> {
  const [{ getSessionUser, isStaffOf }, { adminClient }] = await Promise.all([
    import('@/lib/auth/server'),
    import('@/lib/server/supabase-admin'),
  ]);
  const { db } = adminClient();
  return {
    userId: async () => (await getSessionUser())?.id ?? null,
    isStaff: isStaffOf,
    async shopId(slug) {
      const { data, error } = await db.from('shops').select('id').eq('slug', slug).maybeSingle();
      if (error) throw new Error(`shopId failed: ${error.message}`);
      return (data?.id as string | undefined) ?? null;
    },
    async save(row) {
      const { error } = await db.from('push_subscriptions').upsert(
        { shop_id: row.shopId, user_id: row.userId, endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth },
        { onConflict: 'endpoint' },
      );
      if (error) throw new Error(`savePushSubscription failed: ${error.message}`);
    },
    async remove(userId, endpoint) {
      const { error } = await db.from('push_subscriptions').delete().eq('user_id', userId).eq('endpoint', endpoint);
      if (error) throw new Error(`removePushSubscription failed: ${error.message}`);
    },
  };
}

/** POST /api/shops/<slug>/push: saves this phone's alert subscription (shop staff only). */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(
    request,
    slug,
    async (_deps, shopSlug, body) => {
      const { handleSavePushSubscription } = await import('@/lib/server/push-subscriptions');
      return handleSavePushSubscription(await pushDeps(), shopSlug, body);
    },
    RATE_RULES.safety,
  );
}

/** DELETE /api/shops/<slug>/push: { endpoint } turns alerts off for this phone. */
export async function DELETE(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return runJsonRoute(
    request,
    slug,
    async (_deps, shopSlug, body) => {
      const { handleRemovePushSubscription } = await import('@/lib/server/push-subscriptions');
      return handleRemovePushSubscription(await pushDeps(), shopSlug, body);
    },
    RATE_RULES.safety,
  );
}
