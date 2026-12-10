import type { MetadataRoute } from 'next';
import { DEMO_TENANTS } from '@/lib/repo/demo-shop';

/** The landing page, plus the demo shops in demo mode. Live shops are added once personal links ship. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const pages = ['/', '/terms', '/privacy'];
  if ((process.env.NEXT_PUBLIC_DATA_MODE || 'demo') === 'demo') {
    for (const slug of Object.keys(DEMO_TENANTS)) pages.push(`/s/${slug}`, `/s/${slug}/menu`);
  }
  return pages.map((path) => ({ url: `${base}${path}` }));
}
