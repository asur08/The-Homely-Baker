import type { Product, ShopConfig } from '@/lib/types';
import { demoArtPath, demoArtTint, demoHeroPath, inferDemoArt, type DemoArtSpec } from '@/lib/demo-art';

/**
 * The shop look every customer sees (30 Dec 2026, first made for the sample storefronts):
 * an item with no photo shows a drawing picked from its name (lib/demo-art.ts), and a shop with no
 * cover photo shows a wide drawing of up to three of its bakes at the top. A baker's own photos
 * always win. This only changes what the shop's pages show: nothing here is saved, so the baker's
 * menu editor and kitchen screen still see their items exactly as they made them.
 */

/** Items as the shop's pages show them: a drawing and its card colour for each item with no photo. */
export function withDrawings(products: readonly Product[]): Product[] {
  return products.map((product) => {
    if (product.image) return product;
    const spec = inferDemoArt(product.name);
    return { ...product, image: demoArtPath(spec), bg: demoArtTint(spec.flavour) };
  });
}

/** Up to three different drawings for the top picture, items without a photo first. */
export function topPictureArt(products: readonly Product[]): DemoArtSpec[] {
  const ordered = [...products.filter((p) => !p.image), ...products.filter((p) => p.image)];
  const picked: DemoArtSpec[] = [];
  const seen = new Set<string>();
  for (const product of ordered) {
    const spec = inferDemoArt(product.name);
    const key = `${spec.kind}-${spec.flavour}`;
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(spec);
    if (picked.length === 3) break;
  }
  return picked;
}

/** The shop as its home page shows it: its own cover photo, or a drawing of its bakes. */
export function withTopPicture(shop: ShopConfig, products: readonly Product[]): ShopConfig {
  if (shop.heroImage) return shop;
  const art = topPictureArt(products);
  return art.length > 0 ? { ...shop, heroImage: demoHeroPath(art) } : shop;
}
