import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { getShopRepository, isLiveMode } from '@/lib/repo';
import { designFor, themeStyle } from '@/lib/themes';
import { PREVIEW_THEME_COOKIE, previewTheme } from '@/lib/theme-preview';
import type { ThemePresetName } from '@/lib/types';
import { ToastStack } from '@/components/ui/ToastStack';
import { ThemePreviewBar } from '@/components/themes/ThemePreviewBar';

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

/** A design picked on the /themes gallery (demo mode only); null outside a request. */
async function readPreview(): Promise<ThemePresetName | null> {
  try {
    return previewTheme((await cookies()).get(PREVIEW_THEME_COOKIE)?.value, { live: isLiveMode() });
  } catch {
    return null;
  }
}

/**
 * Resolves the shop tenant by slug, triggers 404 when unknown, and applies the shop's design
 * (colours, fonts, corner shapes and shadow; see lib/themes.ts).
 */
export default async function ShopLayout({ children, params }: ShopLayoutProps) {
  const { slug } = await params;
  const shop = await getShopRepository().getShopBySlug(slug);
  if (!shop) {
    notFound();
  }

  const preview = await readPreview();
  const design = preview ? designFor({ themePreset: preview }) : designFor(shop);

  return (
    <div
      data-shop-slug={shop.slug}
      data-theme={design.id}
      data-chrome={design.chrome}
      data-display-weight={design.displayWeight ? '' : undefined}
      style={themeStyle(design)}
      className="min-h-screen bg-cream font-sans text-ink antialiased"
    >
      {preview && <ThemePreviewBar name={design.name} />}
      {children}
      <ToastStack />
    </div>
  );
}
