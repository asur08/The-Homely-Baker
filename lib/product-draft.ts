import { rupeesToPaise } from '@/lib/money-input';
import { SimpleProductInputSchema, type SimpleProductInput } from '@/lib/schemas';
import type { Product, ProductShape } from '@/lib/types';

// What the product form holds while the baker types: the price stays text until it is checked.

export interface ProductDraft {
  name: string;
  description: string;
  price: string;
  category: string;
  shape: ProductShape;
  bg: string;
  eggless: boolean;
  veg: boolean;
  orderStyle: 'simple' | 'enquiry';
}

export const emptyProductDraft = (): ProductDraft => ({
  name: '',
  description: '',
  price: '',
  category: 'cakes',
  shape: 'round',
  bg: '#F4D9C6',
  eggless: false,
  veg: true,
  orderStyle: 'simple',
});

/** A draft pre-filled from an existing product (price shown in whole rupees). */
export function draftFromProduct(p: Product): ProductDraft {
  return {
    name: p.name,
    description: p.description ?? '',
    price: String(Math.round(p.pricePaise / 100)),
    category: p.category,
    shape: p.shape,
    bg: p.bg,
    eggless: p.eggless,
    veg: p.veg,
    orderStyle: p.orderStyle === 'enquiry' ? 'enquiry' : 'simple',
  };
}

/** Checks a draft. The error is the first problem in plain words. */
export function draftToSimpleInput(d: ProductDraft): { input: SimpleProductInput } | { error: string } {
  const price = rupeesToPaise(d.price);
  if ('error' in price) return { error: price.error };
  const parsed = SimpleProductInputSchema.safeParse({
    ...d,
    description: d.description.trim() || undefined,
    pricePaise: price.paise,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check this item' };
  return { input: parsed.data };
}
