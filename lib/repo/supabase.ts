import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { createEnquiryMethods } from '@/lib/repo/supabase-enquiries';
import { createExtraMethods } from '@/lib/repo/supabase-extras';
import { createOrderMethods } from '@/lib/repo/supabase-orders';
import { createShopLookup, createSupabaseShopRepository, type LiveContext } from '@/lib/repo/supabase-shop';
import type { OrderRepository, ShopRepository } from '@/lib/repo/types';
import { getSupabaseClient } from '@/lib/supabase-client';
import { newUuid } from '@/lib/uuid';

// Live (NEXT_PUBLIC_DATA_MODE=live) repositories on the anon key. Never import lib/server/* here:
// the service-role key must stay on the server.

export { createSupabaseShopRepository } from '@/lib/repo/supabase-shop';

/** How long after this tab's own save a Realtime UPDATE is treated as its echo. */
export const OWN_ECHO_MS = 2_000;
/** Realtime changes this close together cause one reload, not one each. */
export const CHANGE_BURST_MS = 300;

/**
 * Live OrderRepository. `subscribe` fires on same-tab writes and on Realtime changes to the
 * shop's orders and enquiries. The channel is opened only for a signed-in user (staff).
 */
export function createSupabaseOrderRepository(client: SupabaseClient): OrderRepository {
  const listeners = new Map<string, Set<() => void>>();
  /** When this tab last saved a change for each shop (see isOwnEcho). */
  const lastOwnWrite = new Map<string, number>();
  const ctx: LiveContext = {
    client,
    lookup: createShopLookup(client),
    notify: (slug) => {
      lastOwnWrite.set(slug, Date.now());
      listeners.get(slug)?.forEach((cb) => cb());
    },
  };

  /**
   * A Realtime UPDATE that arrives just after this tab saved a change is almost always the echo of
   * that save, which the tab already reloaded for: skip it. New rows (a customer's order or
   * enquiry) always count.
   */
  const isOwnEcho = (slug: string, eventType: string) =>
    eventType === 'UPDATE' && Date.now() - (lastOwnWrite.get(slug) ?? 0) < OWN_ECHO_MS;

  const subscribe = (slug: string, cb: () => void): (() => void) => {
    const slugListeners = listeners.get(slug) ?? new Set<() => void>();
    listeners.set(slug, slugListeners);
    slugListeners.add(cb);

    let closed = false;
    let channel: RealtimeChannel | null = null;
    let burst: ReturnType<typeof setTimeout> | null = null;
    if (typeof window !== 'undefined') {
      // Realtime honours RLS, so only signed-in staff would receive anything: customers skip it.
      Promise.all([ctx.lookup.find(slug), client.auth.getSession()])
        .then(([shopId, { data }]) => {
          if (closed || !shopId || !data.session) return;
          const filter = `shop_id=eq.${shopId}`;
          const onChange = ({ eventType }: { eventType: string }) => {
            if (isOwnEcho(slug, eventType)) return;
            // One save can change several rows (an enquiry and its new order): reload once.
            if (burst) clearTimeout(burst);
            burst = setTimeout(() => {
              burst = null;
              if (!closed) cb();
            }, CHANGE_BURST_MS);
          };
          channel = client
            .channel(`shop-changes:${slug}:${newUuid()}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter }, onChange)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'enquiries', filter }, onChange)
            .subscribe();
        })
        .catch(() => {
          // Realtime is a nicety; same-tab updates still work without it.
        });
    }

    return () => {
      closed = true;
      if (burst) clearTimeout(burst);
      slugListeners.delete(cb);
      if (slugListeners.size === 0) listeners.delete(slug);
      if (channel) void client.removeChannel(channel);
    };
  };

  return {
    ...createOrderMethods(ctx),
    ...createEnquiryMethods(ctx),
    ...createExtraMethods(ctx),
    subscribe,
  };
}

/** Both live repositories on the shared anon client (loaded on demand by lib/repo/live-lazy.ts). */
export function createLiveRepositories(): { shop: ShopRepository; order: OrderRepository } {
  const client = getSupabaseClient();
  return { shop: createSupabaseShopRepository(client), order: createSupabaseOrderRepository(client) };
}
