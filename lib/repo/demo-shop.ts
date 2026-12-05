import type { ShopRepository } from '@/lib/repo/types';
import { ProductSchema, ShopConfigSchema } from '@/lib/schemas';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { config as beurreConfig } from '@/tenants/beurre-de-vanille/config';
import { copy as beurreCopy } from '@/tenants/beurre-de-vanille/copy';
import { products as beurreProducts } from '@/tenants/beurre-de-vanille/products';
import { config as eroorDemoConfig } from '@/tenants/eroor-demo/config';
import { copy as eroorDemoCopy } from '@/tenants/eroor-demo/copy';
import { products as eroorDemoProducts } from '@/tenants/eroor-demo/products';

export interface TenantBundle {
  config: ShopConfig;
  products: Product[];
  copy: ShopCopy;
}

const TENANTS: Record<string, TenantBundle> = {
  'beurre-de-vanille': {
    config: ShopConfigSchema.parse(beurreConfig),
    products: beurreProducts
      .map((product) => ProductSchema.parse(product))
      .sort((a, b) => a.sort - b.sort),
    copy: beurreCopy,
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
  tenants: Record<string, TenantBundle> = TENANTS,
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
  };
}
