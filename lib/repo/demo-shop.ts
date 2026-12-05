import type { ShopRepository } from '@/lib/repo/types';
import { ProductSchema, ShopConfigSchema } from '@/lib/schemas';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import { config as cookieStudioConfig } from '@/tenants/cookie-studio/config';
import { copy as cookieStudioCopy } from '@/tenants/cookie-studio/copy';
import { products as cookieStudioProducts } from '@/tenants/cookie-studio/products';
import { config as eroorDemoConfig } from '@/tenants/eroor-demo/config';
import { copy as eroorDemoCopy } from '@/tenants/eroor-demo/copy';
import { products as eroorDemoProducts } from '@/tenants/eroor-demo/products';

export interface TenantBundle {
  config: ShopConfig;
  products: Product[];
  copy: ShopCopy;
}

const TENANTS: Record<string, TenantBundle> = {
  'eroor-demo': {
    config: ShopConfigSchema.parse(eroorDemoConfig),
    products: eroorDemoProducts
      .map((product) => ProductSchema.parse(product))
      .sort((a, b) => a.sort - b.sort),
    copy: eroorDemoCopy,
  },
  'cookie-studio': {
    config: ShopConfigSchema.parse(cookieStudioConfig),
    products: cookieStudioProducts
      .map((product) => ProductSchema.parse(product))
      .sort((a, b) => a.sort - b.sort),
    copy: cookieStudioCopy,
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
