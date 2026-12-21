import { createHash } from 'node:crypto';
import type { HandlerResult } from '@/lib/server/handler-utils';

/** One limit: at most `limit` requests per `windowSeconds`, counted per address or per shop. */
export interface RateRule {
  name: string;
  by: 'ip' | 'shop';
  limit: number;
  windowSeconds: number;
}

/** Calls the hit_rate_limit database function (migration 0007); true = still allowed. */
export type HitRateLimit = (key: string, limit: number, windowSeconds: number) => Promise<boolean>;

const MIN = 60;

export const RATE_RULES = {
  orders: [
    { name: 'orders', by: 'ip', limit: 10, windowSeconds: 10 * MIN },
    { name: 'orders', by: 'shop', limit: 300, windowSeconds: 60 * MIN },
  ],
  enquiries: [
    { name: 'enquiries', by: 'ip', limit: 5, windowSeconds: 10 * MIN },
    { name: 'enquiries', by: 'shop', limit: 100, windowSeconds: 60 * MIN },
  ],
  /** Photo upload links: enough for a menu or three reference photos, too few to host files. */
  uploads: [{ name: 'uploads', by: 'ip', limit: 12, windowSeconds: 10 * MIN }],
  /** Blocking and unblocking customer numbers from the kitchen. */
  safety: [{ name: 'safety', by: 'ip', limit: 60, windowSeconds: 60 * MIN }],
  fssai: [{ name: 'fssai', by: 'ip', limit: 20, windowSeconds: 60 * MIN }],
  signup: [{ name: 'signup', by: 'ip', limit: 5, windowSeconds: 60 * MIN }],
  slugCheck: [{ name: 'slug-check', by: 'ip', limit: 120, windowSeconds: 10 * MIN }],
  /** Problem reports: a few per person, and a ceiling for everyone together (slug 'all'). */
  reports: [
    { name: 'reports', by: 'ip', limit: 5, windowSeconds: 60 * MIN },
    { name: 'reports', by: 'shop', limit: 60, windowSeconds: 60 * MIN },
  ],
} satisfies Record<string, RateRule[]>;

/** The caller's address as our host reports it (first x-forwarded-for entry), or 'unknown'. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown';
}

/** A short one-way hash, so the database never stores a raw IP address. */
export function hashIp(ip: string): string {
  return createHash('sha256').update(`{PLATFORM}:${ip}`).digest('hex').slice(0, 24);
}

export function rateKey(rule: RateRule, ip: string, slug: string): string {
  return rule.by === 'ip' ? `${rule.name}:ip:${hashIp(ip)}` : `${rule.name}:shop:${slug.toLowerCase()}`;
}

export const rateLimited = (): HandlerResult => ({
  status: 429,
  body: { code: 'rate_limited', message: 'Too many tries. Please wait a few minutes and try again.' },
});

/**
 * Counts this request against every rule; true when any rule is over its limit. A database
 * error (for example migration 0007 not run yet) lets the request through and logs it, so a
 * setup slip never loses a real order.
 */
export async function isRateLimited(
  hit: HitRateLimit,
  rules: readonly RateRule[],
  ip: string,
  slug: string,
): Promise<boolean> {
  for (const rule of rules) {
    try {
      if (!(await hit(rateKey(rule, ip, slug), rule.limit, rule.windowSeconds))) return true;
    } catch (e) {
      console.error('[rate-limit] check failed, letting the request through', e);
    }
  }
  return false;
}
