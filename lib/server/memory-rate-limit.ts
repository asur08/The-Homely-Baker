import type { HitRateLimit } from '@/lib/server/rate-limit';

/**
 * A rate limit kept in this server's memory, for when the database is not set up (demo mode).
 * Each server copy counts on its own, so it is looser than the database one, but it still stops
 * one person flooding the form.
 */
export function createMemoryRateLimit(now: () => number = Date.now): HitRateLimit {
  const windows = new Map<string, { count: number; resetAt: number }>();
  return async (key, limit, windowSeconds) => {
    const t = now();
    if (windows.size > 5000) {
      for (const [k, w] of windows) if (w.resetAt <= t) windows.delete(k);
    }
    const current = windows.get(key);
    if (!current || current.resetAt <= t) {
      windows.set(key, { count: 1, resetAt: t + windowSeconds * 1000 });
      return true;
    }
    current.count += 1;
    return current.count <= limit;
  };
}
