import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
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
    repo.getShopBySlug(slug),
    repo.listProducts(slug),
    repo.getCopy(slug),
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
  const sections = shop.sections ?? [
    'hero',
    'deals',
    'occasions',
    'boxes',
    'signatures',
    'howItWorks',
    'social',
  ];

  const has = (name: string) => sections.includes(name);

  return (
    <>
      {has('hero') && <Hero shop={shop} copy={copy} featuredProducts={heroShowcase} />}
      {(has('deals') || has('appLinks')) && <DealsAndApps shop={shop} copy={copy} />}
      {has('occasions') && <OccasionTiles shop={shop} copy={copy} />}
      {has('boxes') && <BoxSizes shop={shop} products={activeProducts} />}
      {has('signatures') && (
        <SignatureCarousel shop={shop} copy={copy} products={activeProducts} />
      )}
      {has('howItWorks') && <HowItWorks shop={shop} products={activeProducts} />}
      {has('social') && <SocialMarquee shop={shop} products={activeProducts} />}
    </>
  );
}
