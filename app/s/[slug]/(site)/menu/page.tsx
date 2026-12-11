import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { isLightPlan } from '@/lib/shop-plan';
import { MenuClient } from '@/components/menu/MenuClient';

interface MenuPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    occasion?: string | string[];
    category?: string | string[];
    box?: string | string[];
    size?: string | string[];
    product?: string | string[];
  }>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Server-rendered menu entry point reading searchParams cleanly without Suspense build warnings.
 */
export default async function MenuPage({ params, searchParams }: MenuPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const repo = getShopRepository();
  const [shop, products] = await Promise.all([
    repo.getShopBySlug(slug),
    repo.listProducts(slug),
  ]);

  if (!shop) {
    notFound();
  }

  const today = toIstDateString(new Date());
  const soldOutProductIdsByDay = await repo.listSoldOut(slug, today, addDaysToDateString(today, shop.bookingWindowDays));

  const rawSize = firstParam(query.size);
  const parsedSize = rawSize ? Number.parseInt(rawSize, 10) : undefined;
  const initialSize =
    parsedSize !== undefined && Number.isFinite(parsedSize) && parsedSize > 0
      ? parsedSize
      : undefined;

  return (
    <MenuClient
      shop={shop}
      products={products.filter((p) => p.active)}
      initialOccasion={firstParam(query.occasion)}
      initialCategory={firstParam(query.category)}
      initialBox={firstParam(query.box)}
      initialSize={initialSize}
      initialProduct={firstParam(query.product)}
      soldOutProductIdsByDay={soldOutProductIdsByDay}
      lite={isLightPlan(shop)}
    />
  );
}
