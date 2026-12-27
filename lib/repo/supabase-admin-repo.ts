import type { SupabaseClient } from '@supabase/supabase-js';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { productFromRow, shopFromRow } from '@/lib/repo/supabase-mappers';
import { createShopLookup, unwrap } from '@/lib/repo/supabase-shop';
import { categoriesError } from '@/lib/menu-categories';
import { ProductSchema, ShopConfigSchema } from '@/lib/schemas';
import type { ShopCopy } from '@/lib/types';

export const SHOP_NAME_TAKEN_TEXT = 'Another shop already uses that name. Please add your area or your own name to it.';
export const INVALID_CATEGORIES_TEXT = 'Those categories could not be saved. Check each has a name and there are no more than 12.';

type ProductRow = { product_id: string; details: unknown; active?: boolean };

const withRowActive = (row: ProductRow) => {
  const product = productFromRow(row);
  return row.active === undefined ? product : { ...product, active: row.active };
};

/** Live admin edits on the signed-in browser client; RLS limits them to the baker's own shop. */
export function createSupabaseAdminRepository(client: SupabaseClient): ShopAdminRepository {
  const lookup = createShopLookup(client);

  return {
    editable: true,

    async listAllProducts(slug) {
      const shopId = await lookup.id(slug);
      const rows = unwrap(
        'listAllProducts',
        await client.from('products').select('product_id, details, active').eq('shop_id', shopId).order('sort'),
      );
      return ((rows ?? []) as ProductRow[]).map(withRowActive);
    },

    async saveProduct(slug, product) {
      const parsed = ProductSchema.parse(product);
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'saveProduct',
        await client
          .from('products')
          .upsert(
            { shop_id: shopId, product_id: parsed.id, details: parsed, active: parsed.active, sort: parsed.sort },
            { onConflict: 'shop_id,product_id' },
          )
          .select('product_id, details')
          .single(),
      );
      return productFromRow(row as ProductRow);
    },

    async setProductActive(slug, productId, active) {
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'getProduct',
        await client.from('products').select('details').eq('shop_id', shopId).eq('product_id', productId).single(),
      ) as { details: Record<string, unknown> };
      unwrap(
        'setProductActive',
        await client
          .from('products')
          .update({ active, details: { ...row.details, active } })
          .eq('shop_id', shopId)
          .eq('product_id', productId),
      );
    },

    async setSoldOut(slug, day, productIds) {
      const shopId = await lookup.id(slug);
      if (productIds.length === 0) {
        unwrap('clearSoldOut', await client.from('sold_out').delete().eq('shop_id', shopId).eq('day', day));
        return;
      }
      unwrap(
        'setSoldOut',
        await client
          .from('sold_out')
          .upsert({ shop_id: shopId, day, product_ids: productIds }, { onConflict: 'shop_id,day' }),
      );
    },

    async updateShopConfig(slug, config) {
      const shopId = await lookup.id(slug);
      const { plan: _plan, ...editable } = ShopConfigSchema.parse({ ...config, id: shopId, slug });
      void _plan; // billing lives in shops.plan, not in what staff save
      const parsed = editable;
      // Bakers set their own categories, so the stricter rules are checked here as well as in the database.
      const categoryProblem = categoriesError(parsed.categories);
      if (categoryProblem) throw new Error(categoryProblem);
      const result = await client.from('shops').update({ config: parsed }).eq('id', shopId).select('id, slug, plan, config').single();
      // The database refuses a name another shop already uses (migration 0015).
      if (result.error?.message.includes('name_taken')) throw new Error(SHOP_NAME_TAKEN_TEXT);
      if (result.error?.message.includes('invalid_categories')) throw new Error(INVALID_CATEGORIES_TEXT);
      const row = unwrap('updateShopConfig', result);
      return shopFromRow(row as { id: string; slug: string; plan: string; config: unknown });
    },

    async updateShopCopy(slug, copy) {
      const shopId = await lookup.id(slug);
      const row = unwrap('updateShopCopy', await client.from('shops').update({ copy }).eq('id', shopId).select('copy').single());
      return (row as { copy: ShopCopy }).copy;
    },

    async setChime(slug, chime) {
      const shopId = await lookup.id(slug);
      unwrap('setChime', await client.from('shop_settings').update({ chime }).eq('shop_id', shopId));
    },
  };
}
