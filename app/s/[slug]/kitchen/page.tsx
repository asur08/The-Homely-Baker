import { notFound, redirect } from 'next/navigation';
import { getShopRepository, isLiveMode } from '@/lib/repo';
import { resolveKitchenAccess } from '@/lib/auth/access';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { NoAccess } from '@/components/kitchen/NoAccess';

interface KitchenPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ welcome?: string | string[] }>;
}

/** In live mode, the signed-in baker must be staff of this shop. Demo mode needs no login. */
async function checkAccess(slug: string) {
  if (!isLiveMode()) return resolveKitchenAccess({ mode: 'demo', userId: null, isStaff: false });
  const { getSessionUser, isStaffOf } = await import('@/lib/auth/server');
  const user = await getSessionUser();
  const isStaff = user ? await isStaffOf(slug) : false;
  return resolveKitchenAccess({ mode: 'live', userId: user?.id ?? null, isStaff });
}

/**
 * Mobile-first kitchen prep board and enquiry quoting console for the shop owner.
 */
export default async function KitchenPage({ params, searchParams }: KitchenPageProps) {
  const { slug } = await params;
  const welcome = (await searchParams)?.welcome === '1';
  const access = await checkAccess(slug);
  if (access === 'login') redirect(`/login?next=/s/${slug}/kitchen`);
  if (access === 'forbidden') return <NoAccess />;

  const repo = getShopRepository();
  const [shop, products, copy] = await Promise.all([
    repo.getShopBySlug(slug),
    repo.listProducts(slug),
    repo.getCopy(slug),
  ]);

  if (!shop) {
    notFound();
  }

  return <KitchenShell shop={shop} products={products.filter((p) => p.active)} copy={copy} welcome={welcome} canLogOut={isLiveMode()} />;
}
