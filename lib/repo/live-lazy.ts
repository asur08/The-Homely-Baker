import type { OrderRepository, ShopRepository } from '@/lib/repo/types';

// Live repositories behind a dynamic import, so @supabase/supabase-js is only downloaded when
// live mode actually makes a call. Demo-mode pages never load it.

type LiveRepos = { shop: ShopRepository; order: OrderRepository };
type AnyMethod = (...args: unknown[]) => unknown;

let loading: Promise<LiveRepos> | null = null;
/** A failed load (offline, chunk error) is not cached: the next call tries again. */
const loadLive = (): Promise<LiveRepos> =>
  (loading ??= import('@/lib/repo/supabase')
    .then((m) => m.createLiveRepositories())
    .catch((error: unknown) => {
      loading = null;
      throw error;
    }));

/** subscribe must answer synchronously: connect once loaded, and cope with an early unsubscribe. */
function lazySubscribe(slug: string, cb: () => void): () => void {
  let closed = false;
  let unsubscribe: (() => void) | null = null;
  loadLive()
    .then((repos) => {
      if (!closed) unsubscribe = repos.order.subscribe(slug, cb);
    })
    .catch(() => {
      // The next repository call reports the failure.
    });
  return () => {
    closed = true;
    unsubscribe?.();
  };
}

/** Every method (all async, apart from subscribe) forwards to the loaded repository. */
function lazy<T extends object>(pick: (repos: LiveRepos) => T): T {
  return new Proxy({} as T, {
    get(_target, prop) {
      if (prop === 'then') return undefined; // not a promise
      if (prop === 'subscribe') return lazySubscribe;
      return (...args: unknown[]) =>
        loadLive().then((repos) => (pick(repos) as unknown as Record<PropertyKey, AnyMethod>)[prop](...args));
    },
  });
}

export const createLazyLiveShopRepository = (): ShopRepository => lazy((repos) => repos.shop);
export const createLazyLiveOrderRepository = (): OrderRepository => lazy((repos) => repos.order);
