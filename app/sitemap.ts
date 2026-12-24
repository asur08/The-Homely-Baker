import type { MetadataRoute } from 'next';
import { DEMO_TENANTS } from '@/lib/repo/demo-shop';
import { getShopRepository } from '@/lib/repo';
import { siteUrl } from '@/lib/brand';
import { shopLink } from '@/lib/share-kit';

// Rebuilt at most once an hour, so a newly listed shop reaches Google without a redeploy.
export const revalidate = 3600;

/**
 * The main pages, plus every shop listed on the Explore page (FSSAI checked and listed by the
 * baker) at its personal link (plan E1). Demo mode lists the demo shops instead.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const urls = ['/', '/explore', '/themes', '/terms', '/privacy'].map((path) => `${base}${path}`);
  if ((process.env.NEXT_PUBLIC_DATA_MODE || 'demo') === 'demo') {
    for (const slug of Object.keys(DEMO_TENANTS)) urls.push(`${base}/s/${slug}`, `${base}/s/${slug}/menu`);
  } else {
    try {
      for (const shop of await getShopRepository().listMarketplaceShops()) {
        const link = shopLink(shop.slug);
        urls.push(link, `${link}/menu`);
      }
    } catch (e) {
      console.error('[sitemap] could not list shops:', e instanceof Error ? e.message : e);
    }
  }
  return urls.map((url) => ({ url }));
}
