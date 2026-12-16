import { cache } from 'react';
import { getShopRepository } from '@/lib/repo';

const perRequest = typeof cache === 'function' ? cache : <T extends (...args: never[]) => unknown>(fn: T): T => fn;

/** Per-request cached shop config lookup across metadata, layouts, and page. */
export const getCachedShop = perRequest((slug: string) => getShopRepository().getShopBySlug(slug));

/** Per-request cached shop copy lookup across site layout and page. */
export const getCachedCopy = perRequest((slug: string) => getShopRepository().getCopy(slug));

/** Per-request cached product catalogue lookup. */
export const getCachedProducts = perRequest((slug: string) => getShopRepository().listProducts(slug));

/** Extracts the first scalar value from a Next.js `searchParams` entry. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Per-request cached "FSSAI number checked" badge (null when none or in demo mode). */
export const getCachedFssaiBadge = perRequest((slug: string) =>
  import('@/lib/repo/fssai-badge').then((m) => m.loadFssaiBadge(slug)),
);
