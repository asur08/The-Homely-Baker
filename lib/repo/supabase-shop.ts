import type { SupabaseClient } from '@supabase/supabase-js';
import { buildMarketplaceSummary } from '@/lib/marketplace';
import { productFromRow, shopFromRow } from '@/lib/repo/supabase-mappers';
import type { ShopRepository } from '@/lib/repo/types';
import type { ShopCopy } from '@/lib/types';

// Browser/server code on the anon key: every read and write here is limited by row-level security.

type DbError = { message: string; code?: string };

/** Returns `result.data`, or throws `<what> failed: <message>` when Supabase reports an error. */
export function unwrap<T>(what: string, result: { data: T; error: DbError | null }): T {
  if (result.error) throw new Error(`${what} failed: ${result.error.message}`);
  return result.data;
}

/** Rows per request. Supabase's "Max rows" setting (1,000 by default) cuts every list there, silently. */
export const PAGE_SIZE = 1000;

/**
 * Reads every row of a list, PAGE_SIZE at a time, so a shop with more than 1,000 orders still
 * sees all of them. `page(from, to)` runs the query with `.range(from, to)`; give it an order with a
 * unique last column (such as id) so no row is skipped or repeated between pages.
 */
export async function unwrapAll<T>(
  what: string,
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: DbError | null }>,
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const rows = unwrap(what, await page(from, from + PAGE_SIZE - 1)) ?? [];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) return all;
  }
}

export interface ShopLookup {
  /** shops.id for a slug this client can see, or null. Found ids are cached (they never change). */
  find(slug: string): Promise<string | null>;
  /** Like `find`, but throws `Unknown shop: <slug>` instead of returning null. */
  id(slug: string): Promise<string>;
}

const lookupByClient = new WeakMap<SupabaseClient, ShopLookup>();

export function createShopLookup(client: SupabaseClient): ShopLookup {
  const existing = lookupByClient.get(client);
  if (existing) return existing;
  const ids = new Map<string, string>();
  const find = async (slug: string) => {
    const cached = ids.get(slug);
    if (cached) return cached;
    const row = unwrap('getShop', await client.from('shops').select('id').eq('slug', slug).maybeSingle());
    if (!row) return null;
    ids.set(slug, row.id as string);
    return row.id as string;
  };
  const lookup: ShopLookup = {
    find,
    async id(slug) {
      const id = await find(slug);
      if (!id) throw new Error(`Unknown shop: ${slug}`);
      return id;
    },
  };
  lookupByClient.set(client, lookup);
  return lookup;
}

/** What the live order-repository parts share. `notify` wakes same-tab subscribers after a write. */
export interface LiveContext {
  client: SupabaseClient;
  lookup: ShopLookup;
  notify(slug: string): void;
}

/** Live ShopRepository: shops, products and copy from Supabase (public reads need an active shop). */
export function createSupabaseShopRepository(client: SupabaseClient): ShopRepository {
  const lookup = createShopLookup(client);
  return {
    async getShopBySlug(slug) {
      const row = unwrap(
        'getShopBySlug',
        await client.from('shops').select('id, slug, plan, config').eq('slug', slug).maybeSingle(),
      );
      return row ? shopFromRow(row) : null;
    },

    async listProducts(slug) {
      const shopId = await lookup.find(slug);
      if (!shopId) return [];
      const rows = unwrap(
        'listProducts',
        await client
          .from('products')
          .select('product_id, details')
          .eq('shop_id', shopId)
          .eq('active', true)
          .order('sort'),
      );
      return (rows ?? []).map(productFromRow);
    },

    async getCopy(slug) {
      const row = unwrap('getCopy', await client.from('shops').select('copy').eq('slug', slug).maybeSingle());
      return row ? (row.copy as ShopCopy) : null;
    },

    async getShopByDomain(host) {
      const row = unwrap(
        'getShopByDomain',
        await client
          .from('shops')
          .select('id, slug, plan, config')
          .eq('custom_domain', host.trim().toLowerCase())
          .eq('active', true)
          .maybeSingle(),
      );
      return row ? shopFromRow(row) : null;
    },

    async listSoldOut(slug, fromDay, toDay) {
      const shopId = await lookup.find(slug);
      if (!shopId) return {};
      const rows = unwrap(
        'listSoldOut',
        await client.from('sold_out').select('day, product_ids').eq('shop_id', shopId).gte('day', fromDay).lte('day', toDay),
      );
      return Object.fromEntries(((rows ?? []) as { day: string; product_ids: string[] }[]).map((r) => [r.day, r.product_ids]));
    },

    async listMarketplaceShops() {
      const rows = unwrap('listMarketplaceShops', await client.rpc('get_marketplace_directory'));
      type DirectoryRow = {
        id: string;
        slug: string;
        plan: string;
        config: unknown;
        taking_orders?: boolean;
        products?: { product_id?: string; details: unknown }[];
        fssai_verified?: boolean;
      };
      const summaries = [];
      for (const row of (rows ?? []) as DirectoryRow[]) {
        // One shop with broken settings must never take the whole directory down: skip it.
        try {
          const shop = shopFromRow(row);
          const products = (Array.isArray(row.products) ? row.products : []).map(productFromRow);
          const summary = buildMarketplaceSummary({
            config: shop,
            products,
            takingOrders: row.taking_orders ?? true,
            fssaiVerified: row.fssai_verified === true,
          });
          if (summary) summaries.push(summary);
        } catch (e) {
          console.error(`[directory] skipped shop ${String(row.slug)}: its settings could not be read`, e);
        }
      }
      return summaries;
    },
  };
}
