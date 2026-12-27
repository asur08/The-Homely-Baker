import { ImageResponse } from 'next/og';
import { notFound } from 'next/navigation';
import { getCachedShop } from '@/lib/repo/request-shop';
import { designFor } from '@/lib/themes';
import { shopLink } from '@/lib/share-kit';
import { BRAND_NAME, siteUrl } from '@/lib/brand';

// The picture WhatsApp, Instagram and Google show when a shop link is shared: the shop's name,
// area and line in its own design colours, with its order link underneath.
export const alt = 'Order from a home baker';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function ShopPreviewImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await getCachedShop(slug);
  // No picture with an order link for a shop that doesn't exist (audit finding 36).
  if (!shop) notFound();
  const { tokens } = designFor(shop ?? { themePreset: 'verbena' });
  const name = shop?.name ?? BRAND_NAME;
  const area = shop?.area ?? '';
  const tagline = shop?.tagline ?? 'Home-baked to order';
  const link = shopLink(slug, {
    siteUrl: siteUrl(),
    rootDomain: process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase() || null,
  }).replace(/^https?:\/\//, '');

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: tokens.cream,
          color: tokens.ink,
          padding: '72px 80px',
          borderLeft: `28px solid ${tokens.accent}`,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {area ? (
            <div style={{ fontSize: 30, letterSpacing: 4, textTransform: 'uppercase', opacity: 0.7 }}>{area}</div>
          ) : null}
          <div style={{ fontSize: name.length > 22 ? 76 : 96, fontWeight: 700, lineHeight: 1.05, marginTop: 16 }}>
            {name}
          </div>
          <div style={{ fontSize: 38, marginTop: 24, opacity: 0.85 }}>{tagline}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              background: tokens.ink,
              color: tokens.cream,
              fontSize: 32,
              padding: '16px 30px',
              borderRadius: 999,
            }}
          >
            Order online: {link}
          </div>
          <div style={{ fontSize: 26, opacity: 0.6 }}>{BRAND_NAME}</div>
        </div>
      </div>
    ),
    size,
  );
}
