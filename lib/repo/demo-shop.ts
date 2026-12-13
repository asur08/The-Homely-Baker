import { buildMarketplaceSummary } from '@/lib/marketplace';
import type { ShopRepository } from '@/lib/repo/types';
import { ProductSchema, ShopConfigSchema } from '@/lib/schemas';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { config as candyConfig } from '@/tenants/candy-demo/config';
import { copy as candyCopy } from '@/tenants/candy-demo/copy';
import { products as candyProducts } from '@/tenants/candy-demo/products';
import { config as eroorDemoConfig } from '@/tenants/eroor-demo/config';
import { copy as eroorDemoCopy } from '@/tenants/eroor-demo/copy';
import { products as eroorDemoProducts } from '@/tenants/eroor-demo/products';

export interface TenantBundle {
  config: ShopConfig;
  products: Product[];
  copy: ShopCopy;
}

/** Every demo tenant, validated. Also the source for `npm run seed` (live mode). */
export const DEMO_TENANTS: Record<string, TenantBundle> = {
  'candy-demo': {
    config: ShopConfigSchema.parse(candyConfig),
    products: candyProducts
      .map((product) => ProductSchema.parse(product))
      .sort((a, b) => a.sort - b.sort),
    copy: candyCopy,
  },
  'eroor-demo': {
    config: ShopConfigSchema.parse(eroorDemoConfig),
    products: eroorDemoProducts
      .map((product) => ProductSchema.parse(product))
      .sort((a, b) => a.sort - b.sort),
    copy: eroorDemoCopy,
  },
};

/** Creates a ShopRepository backed by Zod-validated tenant config and product files. */
export function createDemoShopRepository(
  tenants: Record<string, TenantBundle> = DEMO_TENANTS,
): ShopRepository {
  return {
    async getShopBySlug(slug) {
      return tenants[slug]?.config ?? null;
    },
    async listProducts(slug) {
      return tenants[slug]?.products ?? [];
    },
    async getCopy(slug) {
      return tenants[slug]?.copy ?? null;
    },
    async getShopByDomain() {
      return null;
    },
    async listSoldOut() {
      return {};
    },
    async listMarketplaceShops() {
      return Object.values(tenants)
        .map((t) => buildMarketplaceSummary({ config: t.config, products: t.products, takingOrders: true }))
        .filter((s): s is NonNullable<typeof s> => s !== null);
    },
  };
}
