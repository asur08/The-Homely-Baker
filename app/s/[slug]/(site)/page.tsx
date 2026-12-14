import { Fragment, type ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { getCachedCopy, getCachedProducts, getCachedShop } from '@/lib/repo/request-shop';
import { BoxSizes } from '@/components/site/BoxSizes';
import { DealsAndApps } from '@/components/site/DealsAndApps';
import { Hero } from '@/components/site/Hero';
import { HowItWorks } from '@/components/site/HowItWorks';
import { OccasionTiles } from '@/components/site/OccasionTiles';
import { SignatureCarousel } from '@/components/site/SignatureCarousel';
import { SocialMarquee } from '@/components/site/SocialMarquee';
import { LiteHome } from '@/components/site/LiteHome';
import { isLightPlan } from '@/lib/shop-plan';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';

interface StorefrontPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Config-driven storefront page composed from tenant sections order.
 */
export default async function StorefrontPage({ params }: StorefrontPageProps) {
  const { slug } = await params;
  const repo = getShopRepository();
  const [shop, products, copy] = await Promise.all([
    getCachedShop(slug),
    getCachedProducts(slug),
    getCachedCopy(slug),
  ]);

  if (!shop || !copy) {
    notFound();
  }

  const activeProducts = products.filter((p) => p.active);

  if (isLightPlan(shop)) {
    const today = toIstDateString(new Date());
    const soldOut = await repo.listSoldOut(slug, today, addDaysToDateString(today, shop.bookingWindowDays));
    return <LiteHome shop={shop} copy={copy} products={activeProducts} soldOutProductIdsByDay={soldOut} />;
  }

  const featured = activeProducts.filter((p) => p.featured);
  const heroShowcase = featured.length > 0 ? featured : activeProducts;
  // Customers see the menu before delivery-app links (design audit F9), so deals come after signatures.
  const sections = shop.sections ?? [
    'hero',
    'occasions',
    'boxes',
    'signatures',
    'deals',
    'howItWorks',
    'social',
  ];

  // Sections render in the shop's own order. Deals and app links share one panel, shown once.
  const blocks: Record<string, ReactNode> = {
    hero: <Hero shop={shop} copy={copy} featuredProducts={heroShowcase} />,
    deals: <DealsAndApps shop={shop} copy={copy} />,
    occasions: <OccasionTiles shop={shop} copy={copy} />,
    boxes: <BoxSizes shop={shop} products={activeProducts} />,
    signatures: <SignatureCarousel shop={shop} copy={copy} products={activeProducts} />,
    howItWorks: <HowItWorks shop={shop} products={activeProducts} />,
    social: <SocialMarquee shop={shop} products={activeProducts} />,
  };
  const ordered: string[] = [];
  for (const name of sections) {
    const key = name === 'appLinks' ? 'deals' : name;
    if (key in blocks && !ordered.includes(key)) ordered.push(key);
  }

  return (
    <>
      {ordered.map((key) => (
        <Fragment key={key}>{blocks[key]}</Fragment>
      ))}
    </>
  );
}
