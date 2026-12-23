'use client';

import type { CSSProperties, ReactNode } from 'react';
import { BadgeCheck, Clock, Link2, MessageCircle, ShoppingBag, Truck } from 'lucide-react';
import { sampleOrderLink } from '@/lib/brand';
import { formatInr } from '@/lib/format';
import { shopCopyFor } from '@/lib/shop-builder';
import { artFor } from '@/lib/theme-art';
import { designFor, themeStyle } from '@/lib/themes';
import { ArtThemeProvider } from '@/components/themes/art/ArtContext';
import { Motif } from '@/components/themes/art/Motif';
import { ShapePlaceholder } from '@/components/ui/ShapePlaceholder';
import type { PreviewShop } from '@/components/signup/preview-draft';

/** Wraps a part of the shop so it pops in again whenever `value` changes (see live-preview.css). */
function Pop({ value, children, className = '' }: { value: string; children: ReactNode; className?: string }) {
  return (
    <span key={value} className={`lp-pop ${className}`}>
      {children}
    </span>
  );
}

const pill = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold';

/**
 * The baker's own shop page, drawn small from their sign-up answers, in the design they picked
 * (colours, fonts, corners and the design's drawings). Taps do nothing: it is a picture that moves.
 */
export function LiveShopPreview({ shop }: { shop: PreviewShop }) {
  const design = designFor({ themePreset: shop.themePreset });
  const art = artFor(design.id);
  const copy = shopCopyFor(shop.name, shop.area ?? 'Your area');
  const monogram = shop.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div
      key={design.id}
      data-theme={design.id}
      data-display-weight={design.displayWeight ? '' : undefined}
      data-testid="live-shop-preview"
      style={themeStyle(design)}
      className="lp-repaint min-h-full bg-cream font-sans text-ink"
      inert
    >
      <ArtThemeProvider id={design.id}>
        <div className="flex items-center gap-2 border-b border-ink/12 px-4 py-3">
          <Pop
            value={monogram}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-cream"
          >
            {monogram || '?'}
          </Pop>
          <Pop value={shop.name} className="min-w-0 flex-1 truncate font-display text-base">
            {shop.name}
          </Pop>
          <span className={`${pill} bg-ink text-cream`}>
            <ShoppingBag className="h-3 w-3" aria-hidden="true" /> Basket
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-butter/70 px-4 py-1.5 text-[11px]">
          <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          <Pop value={shop.slug} className="min-w-0 truncate font-semibold">
            {sampleOrderLink(shop.slug)}
          </Pop>
          {shop.linkFree && (
            <Pop value="free" className="ml-auto shrink-0">
              <BadgeCheck className="h-3.5 w-3.5 text-success" aria-label="Link is free" />
            </Pop>
          )}
        </div>

        <section className="relative overflow-hidden border-b border-ink/10 px-4 pt-4 pb-5">
          <div className="theme-art lp-art" data-art-line={art.line} data-art-energy={art.energy} aria-hidden="true">
            {[art.motifs[1], art.motifs[0], art.motifs[2], art.motifs[3]].map((name, i) => (
              <span
                key={`${name}-${i}`}
                className="lp-art-item"
                data-big={i === 1 ? '' : undefined}
                style={{ '--i': i } as CSSProperties}
              >
                <span className="art-float">
                  <Motif name={name} className="h-full w-full" />
                </span>
              </span>
            ))}
          </div>
          <p className="mt-3 text-[10px] font-semibold tracking-[0.12em] text-ink/70 uppercase">
            <Pop value={copy.heroEyebrow}>{copy.heroEyebrow}</Pop>
          </p>
          <p className="mt-1.5 font-display text-[1.6rem] leading-[1.06]">
            <Pop value={copy.heroTitle}>{copy.heroTitle}</Pop>
          </p>
          <p className="mt-2 text-xs leading-relaxed text-ink/80">{copy.heroSubtitle}</p>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <span className="rounded-[var(--radius-button)] bg-ink px-3.5 py-1.5 text-[11px] font-semibold text-cream">
              {copy.heroPrimaryCta}
            </span>
            {shop.whatsapp && (
              <Pop
                value="wa"
                className="inline-flex items-center gap-1 rounded-[var(--radius-button)] border border-ink/25 px-3 py-1.5 text-[11px] font-semibold"
              >
                <MessageCircle className="h-3 w-3" aria-hidden="true" /> Order on WhatsApp
              </Pop>
            )}
          </div>
          {shop.cutoff && (
            <Pop value={shop.cutoff} className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-ink/80">
              <Clock className="h-3 w-3" aria-hidden="true" /> {shop.cutoff}
            </Pop>
          )}
        </section>

        {(shop.upi || shop.fssai) && (
          <div className="flex flex-wrap gap-1.5 px-4 pt-3">
            {shop.upi && (
              <Pop value={`upi-${shop.advancePercent}`} className={`${pill} bg-success/15 text-success-ink`}>
                {shop.advancePercent > 0 ? `${shop.advancePercent}% advance by UPI` : 'Pay by UPI'}
              </Pop>
            )}
            {shop.fssai && (
              <Pop value="fssai" className={`${pill} border border-ink/15`}>
                FSSAI licence added
              </Pop>
            )}
          </div>
        )}

        <section className="px-4 pt-4 pb-4">
          <p className="font-display text-lg">{copy.signatureHeading}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {shop.items.map((item) => (
              <Pop
                key={item.key}
                value={`${item.key}-${item.name}`}
                className="block rounded-[var(--radius-card)] border border-ink/12 bg-cream p-2"
              >
                <ShapePlaceholder shape={item.shape} bg={item.bg} label={item.name} className="h-20 w-full" />
                <span className="mt-1.5 block truncate font-display text-sm leading-tight">{item.name}</span>
                <span className="mt-1 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold tabular-nums">
                    {item.enquiry ? 'Ask for a price' : item.pricePaise !== null ? formatInr(item.pricePaise) : '₹ ...'}
                  </span>
                  <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-cream">
                    {item.enquiry ? 'Ask' : 'Add'}
                  </span>
                </span>
                {item.eggless && (
                  <span className={`${pill} mt-1.5 bg-success/15 px-2 py-0.5 text-[10px] text-success-ink`}>
                    Eggless
                  </span>
                )}
              </Pop>
            ))}
            {shop.items.length < 2 &&
              Array.from({ length: 2 - shop.items.length }, (_, i) => (
                <span
                  key={`ghost-${i}`}
                  className="grid h-[132px] place-items-center rounded-[var(--radius-card)] border border-dashed border-ink/25 px-2 text-center text-[11px] text-ink/70"
                >
                  {shop.items.length === 0 && i === 0 ? 'Your first bake goes here' : 'Another bake'}
                </span>
              ))}
          </div>
        </section>

        {(shop.zones.length > 0 || shop.hours) && (
          <section className="border-t border-ink/10 px-4 py-3 text-[11px]">
            {shop.zones.length > 0 && (
              <p className="flex flex-wrap items-center gap-1.5">
                <Truck className="h-3 w-3" aria-hidden="true" />
                {shop.zones.map((z) => (
                  <Pop key={z} value={z} className={`${pill} border border-ink/15 py-0.5`}>
                    {z}
                  </Pop>
                ))}
              </p>
            )}
            {shop.hours && (
              <Pop value={shop.hours} className="mt-1.5 block text-ink/75">
                {shop.hours}
              </Pop>
            )}
          </section>
        )}

        <footer className="border-t border-ink/10 px-4 py-3 text-[10px] text-ink/70">{copy.footerNote}</footer>
      </ArtThemeProvider>
    </div>
  );
}
