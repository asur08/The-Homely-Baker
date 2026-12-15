import type { Product, ShopConfig, ShopCopy } from '@/lib/types';

/** What the baker's kitchen can change about their own shop. Live mode runs under the baker's login (RLS). */
export interface ShopAdminRepository {
  /** False in demo mode: the Menu and Settings tabs are read-only there. */
  readonly editable: boolean;
  /** Every product, hidden ones included, in menu order. */
  listAllProducts(slug: string): Promise<Product[]>;
  /** Checks the product and saves it (insert or update by product id). */
  saveProduct(slug: string, product: Product): Promise<Product>;
  setProductActive(slug: string, productId: string, active: boolean): Promise<void>;
  /** Replaces that day's sold-out list; an empty list clears the day. */
  setSoldOut(slug: string, day: string, productIds: string[]): Promise<void>;
  /** Checks and saves the shop settings. Id and slug always come from the database row. */
  updateShopConfig(slug: string, config: ShopConfig): Promise<ShopConfig>;
  updateShopCopy(slug: string, copy: ShopCopy): Promise<ShopCopy>;
  setChime(slug: string, chime: boolean): Promise<void>;
}
