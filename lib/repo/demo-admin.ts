import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { DEMO_TENANTS, type TenantBundle } from '@/lib/repo/demo-shop';

const readOnly = async (): Promise<never> => {
  throw new Error('Editing needs live mode.');
};

/** Demo mode: the tenant files can be viewed but not edited. */
export function createDemoAdminRepository(tenants: Record<string, TenantBundle> = DEMO_TENANTS): ShopAdminRepository {
  return {
    editable: false,
    async listAllProducts(slug) {
      return tenants[slug]?.products ?? [];
    },
    saveProduct: readOnly,
    setProductActive: readOnly,
    setSoldOut: readOnly,
    updateShopConfig: readOnly,
    updateShopCopy: readOnly,
    setChime: readOnly,
  };
}
