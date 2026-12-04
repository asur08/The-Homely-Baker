import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { Hero } from '@/components/site/Hero';
import { OccasionTiles } from '@/components/site/OccasionTiles';
import { SignatureGrid } from '@/components/site/SignatureGrid';
import { DealsAndApps } from '@/components/site/DealsAndApps';

interface StorefrontPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Config-driven shop landing page rendered via ShopRepository.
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
  const featured = activeProducts.filter((p) => p.featured);
  const heroShowcase = featured.length > 0 ? featured : activeProducts;

  return (
    <>
      <Hero shop={shop} copy={copy} featuredProducts={heroShowcase} />
      <OccasionTiles shop={shop} copy={copy} />
      <SignatureGrid shop={shop} copy={copy} products={activeProducts} />
      <DealsAndApps shop={shop} copy={copy} />
    </>
  );
}
