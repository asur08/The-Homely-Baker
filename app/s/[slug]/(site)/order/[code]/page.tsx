import { notFound } from 'next/navigation';
import { firstParam, getCachedProducts, getCachedShop } from '@/lib/repo/request-shop';
import { OrderStatusClient } from '@/components/order/OrderStatusClient';
import { withDrawings } from '@/lib/storefront-look';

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
  const accessToken = firstParam(k) ?? '';
  const [shop, products] = await Promise.all([
    getCachedShop(slug),
    getCachedProducts(slug),
  ]);

  if (!shop) {
    notFound();
  }

  return (
    <OrderStatusClient
      shop={shop}
      products={withDrawings(products)}
      code={decodeURIComponent(code)}
      accessToken={accessToken}
    />
  );
}
