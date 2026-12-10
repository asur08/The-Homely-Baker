import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getShopRepository, isLiveMode } from '@/lib/repo';
import { resolveKitchenAccess } from '@/lib/auth/access';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { NoAccess } from '@/components/kitchen/NoAccess';
import { WelcomeBanner } from '@/components/kitchen/WelcomeBanner';
import { toIstDateString } from '@/lib/lead-time';

/** Private page (kept out of search results) that bakers can add to their home screen. */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return {
    robots: { index: false, follow: false },
    manifest: `/s/${slug}/kitchen/manifest.webmanifest`,
  };
}

interface KitchenPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ welcome?: string }>;
}

async function kitchenAccess(slug: string) {
  if (!isLiveMode()) return resolveKitchenAccess({ mode: 'demo', userId: null, isStaff: false });
  const { getSessionUser, isStaffOf } = await import('@/lib/auth/server');
  const user = await getSessionUser();
  const isStaff = user ? await isStaffOf(slug) : false;
  return resolveKitchenAccess({ mode: 'live', userId: user?.id ?? null, isStaff });
}

/**
 * Mobile-first kitchen prep board and enquiry quoting console for the shop owner.
 * In live mode only signed-in staff of this shop get in.
 */
export default async function KitchenPage({ params, searchParams }: KitchenPageProps) {
  const { slug } = await params;
  const repo = getShopRepository();
  const [shop, products] = await Promise.all([repo.getShopBySlug(slug), repo.listProducts(slug)]);

  if (!shop) {
    notFound();
  }

  const access = await kitchenAccess(slug);
  if (access === 'login') redirect(`/login?next=/s/${slug}/kitchen`);
  if (access === 'forbidden') return <NoAccess shopName={shop.name} />;

  const today = toIstDateString(new Date());
  const [copy, soldOut, query] = await Promise.all([
    repo.getCopy(slug),
    repo.listSoldOut(slug, today, today),
    searchParams ?? Promise.resolve({ welcome: undefined }),
  ]);

  return (
    <>
      {query.welcome === '1' && <WelcomeBanner slug={slug} />}
      <KitchenShell shop={shop} products={products.filter((p) => p.active)} copy={copy} soldOutToday={soldOut[today] ?? []} />
    </>
  );
}
