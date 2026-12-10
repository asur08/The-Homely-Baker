import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { Header } from '@/components/site/Header';
import { PausedBanner } from '@/components/site/PausedBanner';
import { Footer } from '@/components/site/Footer';
import { SmoothScrollProvider } from '@/components/site/SmoothScrollProvider';
import { PageTransitionProvider } from '@/components/site/PageTransition';
import { Preloader } from '@/components/site/Preloader';
import { LiteShell } from '@/components/site/LiteShell';
import { isLightPlan } from '@/lib/shop-plan';
import { cookies } from 'next/headers';
import { LANG_COOKIE, parseLang } from '@/lib/i18n/lang';
import type { Lang } from '@/lib/i18n/dictionary';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';

/** The customer's language from the `lang` cookie (English outside a request, e.g. in tests). */
async function readLang(): Promise<Lang> {
  try {
    return parseLang((await cookies()).get(LANG_COOKIE)?.value);
  } catch {
    return 'en';
  }
}

interface ShopSiteLayoutProps {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * Customer-facing storefront shell with smooth scroll, first-visit Preloader, and Box-Fold transitions.
 */
export default async function ShopSiteLayout({ children, params }: ShopSiteLayoutProps) {
  const { slug } = await params;
  const repo = getShopRepository();
  const [shop, copy] = await Promise.all([repo.getShopBySlug(slug), repo.getCopy(slug)]);

  if (!shop || !copy) {
    notFound();
  }

  const lang = await readLang();

  if (isLightPlan(shop)) {
    return (
      <LanguageProvider initialLang={lang}>
        <LiteShell shop={shop} copy={copy}>
          {children}
        </LiteShell>
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider initialLang={lang}>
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
            <Footer shop={shop} copy={copy} />
          </div>
        </PageTransitionProvider>
      </SmoothScrollProvider>
    </LanguageProvider>
  );
}
