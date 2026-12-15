import type { SupabaseClient } from '@supabase/supabase-js';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { productFromRow } from '@/lib/repo/supabase-mappers';
import { unwrap } from '@/lib/repo/supabase-shop';
import { ProductSchema, ShopConfigSchema } from '@/lib/schemas';
import type { ShopCopy } from '@/lib/types';

/** Live admin repository on the signed-in browser client. RLS limits every write to the baker's own shop. */
export function createSupabaseAdminRepository(client: SupabaseClient): ShopAdminRepository {
  const shopRow = async (slug: string): Promise<{ id: string; slug: string }> => {
    const row = unwrap('getShop', await client.from('shops').select('id, slug').eq('slug', slug).maybeSingle());
    if (!row) throw new Error(`Unknown shop: ${slug}`);
    return row as { id: string; slug: string };
  };

  return {
    editable: true,

    async listAllProducts(slug) {
      const { id } = await shopRow(slug);
      const rows = unwrap(
        'listAllProducts',
        await client.from('products').select('product_id, details, active, sort').eq('shop_id', id).order('sort'),
      ) as { product_id: string; details: unknown; active: boolean; sort: number }[] | null;
      return (rows ?? []).map((row) => ({ ...productFromRow(row), active: row.active, sort: row.sort }));
    },

    async saveProduct(slug, product) {
      const parsed = ProductSchema.parse(product);
      const { id } = await shopRow(slug);
      unwrap(
        'saveProduct',
        await client
          .from('products')
          .upsert(
            { shop_id: id, product_id: parsed.id, details: parsed, active: parsed.active, sort: parsed.sort },
            { onConflict: 'shop_id,product_id' },
          ),
      );
      return parsed;
    },

    async setProductActive(slug, productId, active) {
      const { id } = await shopRow(slug);
      unwrap('setProductActive', await client.from('products').update({ active }).eq('shop_id', id).eq('product_id', productId));
    },

    async setSoldOut(slug, day, productIds) {
      const { id } = await shopRow(slug);
      if (productIds.length === 0) {
        unwrap('setSoldOut', await client.from('sold_out').delete().eq('shop_id', id).eq('day', day));
        return;
      }
      unwrap(
        'setSoldOut',
        await client.from('sold_out').upsert({ shop_id: id, day, product_ids: productIds }, { onConflict: 'shop_id,day' }),
      );
    },

    async updateShopConfig(slug, config) {
      const row = await shopRow(slug);
      const parsed = ShopConfigSchema.parse({ ...config, id: row.id, slug: row.slug });
      unwrap('updateShopConfig', await client.from('shops').update({ config: parsed }).eq('id', row.id));
      return parsed;
    },

    async updateShopCopy(slug, copy: ShopCopy) {
      const { id } = await shopRow(slug);
      unwrap('updateShopCopy', await client.from('shops').update({ copy }).eq('id', id));
      return copy;
    },

    async setChime(slug, chime) {
      const { id } = await shopRow(slug);
      unwrap('setChime', await client.from('shop_settings').update({ chime }).eq('shop_id', id));
    },
  };
}
