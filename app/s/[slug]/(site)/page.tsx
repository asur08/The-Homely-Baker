import { Fragment, type ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getCachedStorefrontAccess } from '@/lib/repo/storefront-access';
import { ShopNotOpenYet } from '@/components/site/ShopNotOpenYet';
import { getShopRepository } from '@/lib/repo';
import { getCachedCopy, getCachedFssaiBadge, getCachedProducts, getCachedShop } from '@/lib/repo/request-shop';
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
import { ArtDivider } from '@/components/themes/art/ArtDivider';
import { ArtRibbon } from '@/components/themes/art/ArtRibbon';
import { jsonLdText, shopJsonLd } from '@/lib/shop-structured-data';
import { shopLink } from '@/lib/share-kit';
import { withDrawings, withTopPicture } from '@/lib/storefront-look';
import type { Metadata } from 'next';

interface StorefrontPageProps {
  params: Promise<{ slug: string }>;
}

/** One address for Google on the shop's home page: its personal link (plan E2). */
export async function generateMetadata({ params }: StorefrontPageProps): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getCachedShop(slug);
  return shop ? { alternates: { canonical: shopLink(shop.slug) } } : {};
}

/**
 * Config-driven storefront page composed from tenant sections order.
 */
export default async function StorefrontPage({ params }: StorefrontPageProps) {
  const { slug } = await params;
  const repo = getShopRepository();
  const [savedShop, products, copy] = await Promise.all([
    getCachedShop(slug),
    getCachedProducts(slug),
    getCachedCopy(slug),
  ]);

  if (!savedShop || !copy) {
    notFound();
  }

  if ((await getCachedStorefrontAccess(slug)) === 'closed') {
    return <ShopNotOpenYet shopName={savedShop.name} />;
  }

  // Drawings for items with no photo, and a drawn top picture unless the baker has a cover photo.
  const activeProducts = withDrawings(products.filter((p) => p.active));
  const shop = withTopPicture(savedShop, products.filter((p) => p.active));

  if (isLightPlan(shop)) {
    const today = toIstDateString(new Date());
    const [soldOut, fssaiBadge] = await Promise.all([
      repo.listSoldOut(slug, today, addDaysToDateString(today, shop.bookingWindowDays)),
      getCachedFssaiBadge(slug),
    ]);
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(shopJsonLd(shop)) }} />
        <LiteHome shop={shop} copy={copy} products={activeProducts} soldOutProductIdsByDay={soldOut} fssaiBadge={fssaiBadge} />
      </>
    );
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

  // The design's drawings join the sections: a moving ribbon of the shop's bakes under the hero,
  // and the design's ornament between the other sections (lib/theme-art.ts).
  const ribbonNames = (featured.length > 0 ? featured : activeProducts).map((p) => p.name);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(shopJsonLd(shop)) }} />
      {ordered.map((key, index) => {
        const prev = ordered[index - 1];
        return (
          <Fragment key={key}>
            {prev === 'hero' ? (
              <ArtRibbon slug={shop.slug} names={ribbonNames} />
            ) : (
              index > 0 && <ArtDivider />
            )}
            {blocks[key]}
          </Fragment>
        );
      })}
      {ordered.at(-1) === 'hero' && <ArtRibbon slug={shop.slug} names={ribbonNames} />}
    </>
  );
}
