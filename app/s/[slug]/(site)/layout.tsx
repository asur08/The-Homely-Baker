import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { Header } from '@/components/site/Header';
import { PausedBanner } from '@/components/site/PausedBanner';
import { Footer } from '@/components/site/Footer';

interface ShopSiteLayoutProps {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * Customer-facing storefront shell with Header, live PausedBanner, and Footer.
 */
export default async function ShopSiteLayout({ children, params }: ShopSiteLayoutProps) {
  const { slug } = await params;
  const repo = getShopRepository();
  const [shop, copy] = await Promise.all([repo.getShopBySlug(slug), repo.getCopy(slug)]);

  if (!shop || !copy) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header shop={shop} />
      <PausedBanner
        slug={shop.slug}
        message={copy.pausedBanner}
        whatsapp={shop.whatsapp}
        shopName={shop.name}
      />
      <main className="flex-1">{children}</main>
      <Footer shop={shop} copy={copy} />
    </div>
  );
}
