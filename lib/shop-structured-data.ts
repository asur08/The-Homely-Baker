import type { ShopConfig } from '@/lib/types';
import { shopLink } from '@/lib/share-kit';

/**
 * Facts Google reads to show a shop as a local bakery (plan E2). Only what the shop page already
 * shows the public: name, line, area and link. The street address and phone number are left out.
 */
export function shopJsonLd(shop: ShopConfig, link = shopLink(shop.slug)): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: shop.name,
    description: shop.tagline,
    url: link,
    image: `${link}/opengraph-image`,
    address: { '@type': 'PostalAddress', addressLocality: shop.area, addressCountry: 'IN' },
    hasMenu: `${link}/menu`,
  };
}

/** The JSON for a <script type="application/ld+json">, with "<" escaped so it cannot end the tag. */
export const jsonLdText = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');
