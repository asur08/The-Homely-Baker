import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { OrderStatusClient } from '@/components/order/OrderStatusClient';

interface OrderStatusPageProps {
  params: Promise<{ slug: string; code: string }>;
}

/**
 * Server-rendered entry point for live order tracking and UPI QR payment.
 */
export default async function OrderStatusPage({ params }: OrderStatusPageProps) {
  const { slug, code } = await params;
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
    />
  );
}
