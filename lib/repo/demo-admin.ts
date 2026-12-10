import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { DEMO_TENANTS } from '@/lib/repo/demo-shop';

export const DEMO_EDIT_MESSAGE = 'Editing needs live mode.';

const readOnly = async (): Promise<never> => {
  throw new Error(DEMO_EDIT_MESSAGE);
};

/** Demo mode shows the menu and settings but never changes the tenant files. */
export function createDemoAdminRepository(): ShopAdminRepository {
  return {
    editable: false,
    async listAllProducts(slug) {
      return DEMO_TENANTS[slug]?.products ?? [];
    },
    saveProduct: readOnly,
    setProductActive: readOnly,
    setSoldOut: readOnly,
    updateShopConfig: readOnly,
    updateShopCopy: readOnly,
    setChime: readOnly,
  };
}
