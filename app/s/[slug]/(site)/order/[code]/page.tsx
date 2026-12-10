import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { OrderStatusClient } from '@/components/order/OrderStatusClient';

/** Private pages: keep them out of search results. */
export const metadata = { robots: { index: false, follow: false } };

interface OrderStatusPageProps {
  params: Promise<{ slug: string; code: string }>;
  searchParams: Promise<{ k?: string | string[] }>;
}

/**
 * Server-rendered entry point for live order tracking and UPI QR payment.
 */
export default async function OrderStatusPage({ params, searchParams }: OrderStatusPageProps) {
  const { slug, code } = await params;
  const { k } = await searchParams;
  // A missing/blank token is passed as '' so it never matches (shows the not-found state).
  const accessToken = (Array.isArray(k) ? k[0] : k) ?? '';
  const repo = getShopRepository();
  const [shop, products] = await Promise.all([
    repo.getShopBySlug(slug),
    repo.listProducts(slug),
  ]);

  if (!shop) {
    notFound();
  }

  return (
    <OrderStatusClient
      shop={shop}
      products={products}
      code={decodeURIComponent(code)}
      accessToken={accessToken}
    />
  );
}
