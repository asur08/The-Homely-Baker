import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getCachedCopy, getCachedFssaiBadge, getCachedShop } from '@/lib/repo/request-shop';
import { Header } from '@/components/site/Header';
import { PausedBanner } from '@/components/site/PausedBanner';
import { Footer } from '@/components/site/Footer';
import { SmoothScrollProvider } from '@/components/site/SmoothScrollProvider';
import { PageTransitionProvider } from '@/components/site/PageTransition';
import { Preloader } from '@/components/site/Preloader';
import { LiteShell } from '@/components/site/LiteShell';
import { isLightPlan } from '@/lib/shop-plan';

interface ShopSiteLayoutProps {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * Customer-facing storefront shell with smooth scroll, first-visit Preloader, and Box-Fold transitions.
 */
export default async function ShopSiteLayout({ children, params }: ShopSiteLayoutProps) {
  const { slug } = await params;
  const [shop, copy, fssaiBadge] = await Promise.all([getCachedShop(slug), getCachedCopy(slug), getCachedFssaiBadge(slug)]);

  if (!shop || !copy) {
    notFound();
  }

  if (isLightPlan(shop)) {
    return (
      <LiteShell shop={shop} copy={copy} fssaiBadge={fssaiBadge}>
        {children}
      </LiteShell>
    );
  }

  return (
    <SmoothScrollProvider>
      <PageTransitionProvider mode={shop.transition ?? 'box'} monogram={shop.monogram ?? shop.orderPrefix}>
        <Preloader shop={shop} />
        <div className="flex min-h-screen flex-col">
          <Header shop={shop} />
          <div className="pt-20">
            <PausedBanner
              slug={shop.slug}
              message={copy.pausedBanner}
              whatsapp={shop.whatsapp}
              shopName={shop.name}
            />
          </div>
          <main className="flex-1">{children}</main>
          <Footer shop={shop} copy={copy} fssaiBadge={fssaiBadge} />
        </div>
      </PageTransitionProvider>
    </SmoothScrollProvider>
  );
}
