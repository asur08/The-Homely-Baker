export const ordersKey = (slug: string) => `orders:${slug}`;
export const enquiriesKey = (slug: string) => `enquiries:${slug}`;
export const settingsKey = (slug: string) => `settings:${slug}`;
export const offersKey = (slug: string) => `offers:${slug}`;
export const feedbackKey = (slug: string) => `feedback:${slug}`;
export const channelName = (slug: string) => `platform-orders:${slug}`;

function getStorage(): Storage | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return null;
  }
  return window.localStorage;
}

export function readStorage<T>(key: string, fallback: T): T {
  const storage = getStorage();
  if (!storage) return fallback;
  const raw = storage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      throw new Error('Your browser storage is full. Remove a photo or try a smaller one.');
    }
    throw error;
  }
}

export function generateId(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Manages slug-scoped in-tab listeners, BroadcastChannel sync, and window storage events.
 */
export function createSlugNotifier() {
  const senderId = generateId();
  const listeners = new Map<string, Set<() => void>>();

  const notify = (slug: string): void => {
    listeners.get(slug)?.forEach((cb) => cb());
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
      return;
    }
    try {
      const channel = new BroadcastChannel(channelName(slug));
      channel.postMessage({ type: 'sync', slug, senderId });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors in restricted environments
    }
  };

  const subscribe = (slug: string, cb: () => void): (() => void) => {
    if (typeof window === 'undefined') {
      return () => {};
    }
    let slugListeners = listeners.get(slug);
    if (!slugListeners) {
      slugListeners = new Set();
      listeners.set(slug, slugListeners);
    }
    slugListeners.add(cb);

    const watchedKeys = new Set([
      ordersKey(slug),
      enquiriesKey(slug),
      settingsKey(slug),
      offersKey(slug),
      feedbackKey(slug),
    ]);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || watchedKeys.has(event.key)) {
        cb();
      }
    };
    window.addEventListener('storage', handleStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(channelName(slug));
        channel.onmessage = (event: MessageEvent) => {
          const data = event.data as { senderId?: string } | null | undefined;
          if (data?.senderId === senderId) {
            return;
          }
          cb();
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      slugListeners?.delete(cb);
      if (slugListeners?.size === 0) {
        listeners.delete(slug);
      }
      window.removeEventListener('storage', handleStorage);
      channel?.close();
    };
  };

  return { notify, subscribe };
}
