import type { Product } from '@/lib/types';

/**
 * The FSSAI food mark, worked out from what is in the item so it cannot be set wrong:
 * anything with egg (or marked non-veg) gets the brown non-veg mark.
 */
export function dietMark(product: Pick<Product, 'veg' | 'eggless'>): 'veg' | 'non-veg' {
  return product.veg && product.eggless ? 'veg' : 'non-veg';
}
