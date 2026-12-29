import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { isLiveMode } from '@/lib/repo';
import { getCachedFssaiBadge, getCachedShop } from '@/lib/repo/request-shop';
import { designFor, themeStyle } from '@/lib/themes';
import { PREVIEW_THEME_COOKIE, previewTheme } from '@/lib/theme-preview';
import type { ThemePresetName } from '@/lib/types';
import { ToastStack } from '@/components/ui/ToastStack';
import { ThemePreviewBar } from '@/components/themes/ThemePreviewBar';
import { ArtThemeProvider } from '@/components/themes/art/ArtContext';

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
  const shop = await getCachedShop(slug);
  if (!shop) {
    return { title: 'Shop not found' };
  }
  const title = `${shop.name} — ${shop.area}`;
  // A shop that is not live yet (FSSAI not checked) stays out of search results.
  // Sample storefronts made for outreach never show in search either.
  const live = !shop.demo && (!isLiveMode() || (await getCachedFssaiBadge(slug)) !== null);
  // Title and line for the preview card when the shop's link is shared (the picture is opengraph-image.tsx).
  return {
    title,
    description: shop.tagline,
    openGraph: { type: 'website', title, description: shop.tagline, siteName: shop.name },
    ...(live ? {} : { robots: { index: false, follow: false } }),
  };
}

/** A design picked on the /themes gallery (demo mode only); null outside a request. */
async function readPreview(): Promise<ThemePresetName | null> {
  if (isLiveMode()) return null;
  try {
    return previewTheme((await cookies()).get(PREVIEW_THEME_COOKIE)?.value, { live: false });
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
  const shop = await getCachedShop(slug);
  if (!shop) {
    notFound();
  }

  const preview = await readPreview();
  const design = preview ? designFor({ themePreset: preview }) : designFor(shop);

  return (
    <div
      data-shop-slug={shop.slug}
      data-theme={design.id}
      data-display-weight={design.displayWeight ? '' : undefined}
      style={themeStyle(design)}
      className="min-h-screen bg-cream font-sans text-ink antialiased"
    >
      {preview && <ThemePreviewBar name={design.name} />}
      <ArtThemeProvider id={design.id}>{children}</ArtThemeProvider>
      <ToastStack />
    </div>
  );
}
