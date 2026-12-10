import type { Product, ShopConfig, ShopCopy } from '@/lib/types';

/** Menu and settings edits from the kitchen. Live writes run as the signed-in baker, under RLS. */
export interface ShopAdminRepository {
  /** demo: false (read-only), live: true */
  readonly editable: boolean;
  /** Every product, hidden ones included, ordered by sort. */
  listAllProducts(slug: string): Promise<Product[]>;
  /** Validates with ProductSchema, then upserts on (shop_id, product_id). */
  saveProduct(slug: string, product: Product): Promise<Product>;
  setProductActive(slug: string, productId: string, active: boolean): Promise<void>;
  /** An empty list deletes that day's row. */
  setSoldOut(slug: string, day: string, productIds: string[]): Promise<void>;
  /** Validates with ShopConfigSchema; id and slug always come from the shop row. */
  updateShopConfig(slug: string, config: ShopConfig): Promise<ShopConfig>;
  updateShopCopy(slug: string, copy: ShopCopy): Promise<ShopCopy>;
  setChime(slug: string, chime: boolean): Promise<void>;
}
