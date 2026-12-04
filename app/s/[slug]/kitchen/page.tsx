import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { KitchenShell } from '@/components/kitchen/KitchenShell';

interface KitchenPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Mobile-first kitchen prep board and enquiry quoting console for the shop owner.
 */
export default async function KitchenPage({ params }: KitchenPageProps) {
  const { slug } = await params;
  const repo = getShopRepository();
  const [shop, products] = await Promise.all([
    repo.getShopBySlug(slug),
    repo.listProducts(slug),
  ]);

  if (!shop) {
    notFound();
  }

  return <KitchenShell shop={shop} products={products.filter((p) => p.active)} />;
}
