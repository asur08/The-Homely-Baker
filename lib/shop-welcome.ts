// The "smart" shop welcome (components/site/smart): what each shop's home page shows, worked out
// from what the baker already has. Shops with enough of their own photos get the photo header and
// the moving photo strip; the rest keep the drawn top picture. Nothing here is saved.
import { offersDelivery } from '@/lib/delivery';
import type { Product, ShopConfig, ShopMotion } from '@/lib/types';

/** Photos needed for the stack of photos in the header. */
export const PHOTO_STACK_MIN = 3;
/** Photos needed for the moving strip; with fewer it would keep repeating the same picture. */
export const PHOTO_STRIP_MIN = 4;

export interface ShopPhoto {
  src: string;
  alt: string;
}

export interface WelcomePlan {
  motion: ShopMotion;
  /** The baker's own photos, in menu order (featured first). Drawings never count. */
  photos: ShopPhoto[];
  showPhotoStack: boolean;
  showPhotoStrip: boolean;
  /** Index of the word in the shop name shown slanted in the accent colour, or -1. */
  accentWord: number;
  facts: { label: string; value: string }[];
  steps: { label: string; title: string }[];
}

/** True for a baker's own photo; drawn pictures (lib/storefront-look.ts) live under /demo-art/. */
export function isRealPhoto(src: string | undefined): src is string {
  return typeof src === 'string' && src.trim() !== '' && !src.startsWith('/demo-art/');
}

export function shopPhotos(products: Product[]): ShopPhoto[] {
  const seen = new Set<string>();
  const ordered = [...products.filter((p) => p.active && p.featured), ...products.filter((p) => p.active && !p.featured)];
  const photos: ShopPhoto[] = [];
  for (const p of ordered) {
    if (!isRealPhoto(p.image) || seen.has(p.image)) continue;
    seen.add(p.image);
    photos.push({ src: p.image, alt: p.name });
  }
  return photos;
}

export function shopMotion(shop: Pick<ShopConfig, 'motion'>): ShopMotion {
  return shop.motion === 'calm' ? 'calm' : 'lively';
}

/**
 * The word of a two-or-more word name that gets the slanted accent: the last word with at least
 * three letters ("Chocoholic *Rhapsody*", "The *Cravory*"). One-word names get none.
 */
export function accentWordIndex(name: string): number {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return -1;
  for (let i = words.length - 1; i > 0; i -= 1) {
    if ((words[i] ?? '').replace(/[^\p{L}\p{N}]/gu, '').length >= 3) return i;
  }
  return -1;
}

/** Three short facts under the name: what they bake, where, and when. */
export function shopFacts(shop: ShopConfig, products: Product[]): { label: string; value: string }[] {
  const used = new Set(products.filter((p) => p.active).map((p) => p.category));
  const labels = shop.categories.filter((c) => used.has(c.id)).map((c) => c.label);
  const facts: { label: string; value: string }[] = [];
  if (labels.length > 0) facts.push({ label: 'We bake', value: labels.slice(0, 3).join(' · ') });
  if (shop.area.trim()) facts.push({ label: 'Kitchen', value: shop.area.trim() });
  if (shop.hours.trim()) facts.push({ label: 'Open', value: shop.hours.trim() });
  return facts;
}

/** "How ordering works", in the order the app really runs: order, baker confirms, pay, collect. */
export function orderSteps(shop: ShopConfig): { label: string; title: string }[] {
  const delivers = offersDelivery(shop);
  return [
    { label: 'Choose', title: 'Add your bakes to the basket.' },
    { label: 'Book', title: 'Pick a day and a time slot.' },
    { label: 'Confirm', title: `${shop.name} confirms your order.` },
    {
      label: delivers ? 'Pay & enjoy' : 'Pay & collect',
      title: delivers ? 'Pay by UPI, then pick it up or have it delivered.' : 'Pay by UPI, then pick it up fresh.',
    },
  ];
}

export function welcomePlan(shop: ShopConfig, products: Product[]): WelcomePlan {
  const photos = shopPhotos(products);
  return {
    motion: shopMotion(shop),
    photos,
    showPhotoStack: photos.length >= PHOTO_STACK_MIN,
    showPhotoStrip: photos.length >= PHOTO_STRIP_MIN,
    accentWord: accentWordIndex(shop.name),
    facts: shopFacts(shop, products),
    steps: orderSteps(shop),
  };
}
