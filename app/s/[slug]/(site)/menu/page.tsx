import { notFound } from 'next/navigation';
import { getCachedStorefrontAccess } from '@/lib/repo/storefront-access';
import { ShopNotOpenYet } from '@/components/site/ShopNotOpenYet';
import { getShopRepository } from '@/lib/repo';
import { firstParam, getCachedProducts, getCachedShop } from '@/lib/repo/request-shop';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { isLightPlan } from '@/lib/shop-plan';
import { MenuClient } from '@/components/menu/MenuClient';
import { withDrawings } from '@/lib/storefront-look';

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

/**
 * Server-rendered menu entry point reading searchParams cleanly without Suspense build warnings.
 */
export default async function MenuPage({ params, searchParams }: MenuPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const repo = getShopRepository();
  const [shop, products] = await Promise.all([
    getCachedShop(slug),
    getCachedProducts(slug),
  ]);

  if (!shop) {
    notFound();
  }

  if ((await getCachedStorefrontAccess(slug)) === 'closed') {
    return <ShopNotOpenYet shopName={shop.name} />;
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
      products={withDrawings(products.filter((p) => p.active))}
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
