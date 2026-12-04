import type { Metadata } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { resolveThemeTokens } from '@/lib/themes';
import { ToastStack } from '@/components/ui/ToastStack';

interface ShopLayoutProps {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getShopRepository().getShopBySlug(slug);
  if (!shop) {
    return { title: 'Shop not found' };
  }
  return {
    title: `${shop.name} — ${shop.area}`,
    description: shop.tagline,
  };
}

/**
 * Resolves the shop tenant by slug, triggers 404 when unknown, and injects shop theme CSS variables.
 */
export default async function ShopLayout({ children, params }: ShopLayoutProps) {
  const { slug } = await params;
  const shop = await getShopRepository().getShopBySlug(slug);
  if (!shop) {
    notFound();
  }

  const tokens = resolveThemeTokens(shop);
  const themeStyle = {
    '--c-primary': tokens.primary,
    '--c-ink': tokens.ink,
    '--c-cream': tokens.cream,
    '--c-butter': tokens.butter,
    '--c-accent': tokens.accent,
    '--c-success': tokens.success,
    '--font-display':
      shop.displayFont === 'Gluten' ? 'var(--font-gluten)' : 'var(--font-fraunces)',
  } as CSSProperties;

  return (
    <div
      data-shop-slug={shop.slug}
      style={themeStyle}
      className="min-h-screen bg-cream text-ink antialiased"
    >
      {children}
      <ToastStack />
    </div>
  );
}
