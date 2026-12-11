import type { BoxDefinition, Product } from '@/lib/types';

/** "4, 6 or 12": the sizes a box comes in, for "Sold in boxes of …". */
export function boxSizesText(box: Pick<BoxDefinition, 'sizes'>): string {
  const sizes = box.sizes.map((s) => String(s.size));
  return sizes.length <= 1 ? (sizes[0] ?? '') : `${sizes.slice(0, -1).join(', ')} or ${sizes[sizes.length - 1]}`;
}

/** The box a box-style item goes into (its group's box, or the shop's first). */
export function boxForProduct(boxes: BoxDefinition[], product: Pick<Product, 'boxGroup'>): BoxDefinition | undefined {
  return boxes.find((b) => b.group === product.boxGroup) ?? boxes[0];
}

/** The cheapest box price, shown on cards as "from ₹520". */
export function lowestBoxPricePaise(box: Pick<BoxDefinition, 'sizes'>): number {
  return Math.min(...box.sizes.map((s) => s.pricePaise));
}
