'use client';

import { ArrowRight, ExternalLink, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { ShopConfig, ShopCopy } from '@/lib/types';
import { RotatingBadge } from '@/components/site/RotatingBadge';
import { TransitionLink } from '@/components/site/PageTransition';

interface DealsAndAppsProps {
  shop: ShopConfig;
  copy: ShopCopy;
}

/**
 * Dark overlapping Deals panel with spinning corner badge, delivery zone rates, and Swiggy/Zomato links.
 */
export function DealsAndApps({ shop, copy }: DealsAndAppsProps) {
  const waDigits = shop.whatsapp.replace(/\D/g, '');
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${shop.name}, I would like to ask about today's pre-order availability.`)}`;

  const dealRows =
    shop.deals && shop.deals.length > 0
      ? shop.deals
      : [
          {
            title: 'Counter pickup & local delivery',
            text: `Collect at ${shop.area}, or schedule a delivery slot.`,
          },
          {
            title: 'Rather WhatsApp?',
            text: `Message ${shop.name} directly`,
            href: 'wa',
          },
        ];

  return (
    <section className="relative z-20 -mt-16 mx-auto max-w-6xl px-3 sm:-mt-20 sm:px-6">
      <div className="relative rounded-[var(--radius-modal)] bg-ink px-6 py-10 text-cream shadow-[var(--shadow-warm)] sm:px-10 sm:py-12">
        <RotatingBadge
          monogram={shop.monogram ?? shop.orderPrefix}
          city={shop.area}
          since={shop.since}
          className="absolute -top-12 right-5 sm:right-12"
        />

        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-cream/10 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{shop.area} pickup &amp; scheduled delivery</span>
            </div>

            <h2 className="font-display text-3xl leading-tight font-bold tracking-tight text-cream sm:text-4xl">
              {copy.dealsTitle}
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-cream/80 sm:text-base">
              {copy.dealsSubtitle}
            </p>

            {shop.deliveryZones.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {shop.deliveryZones.map((zone) => (
                  <span
                    key={zone.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-cream/15 bg-cream/10 px-3 py-1 text-xs font-medium text-cream"
                  >
                    <MapPin className="h-3 w-3 text-primary" />
                    <span>
                      {zone.label} · {formatInr(zone.feePaise)}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="divide-y divide-cream/15 lg:col-span-6">
            {dealRows.map((row) => (
              <div key={row.title} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div>
                  <h3 className="font-heading text-sm font-semibold text-primary sm:text-base">
                    {row.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-cream/80 sm:text-sm">
                    {row.text}
                  </p>
                </div>
                {row.href === 'wa' ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={row.title}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream/10 text-cream transition-colors hover:bg-primary hover:text-ink"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                ) : row.href === 'custom' ? (
                  <TransitionLink
                    href={`/s/${shop.slug}/custom`}
                    aria-label={row.title}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream/10 text-cream transition-colors hover:bg-primary hover:text-ink"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </TransitionLink>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>

      {(shop.swiggyUrl || shop.zomatoUrl) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-butter/50 px-5 py-3 text-xs text-ink/80">
          <span>
            Want something in 30 minutes? Order quick treats on delivery apps. Planning ahead?
            Pre-order commission-free here.
          </span>
          <div className="flex items-center gap-3 font-semibold text-ink">
            {shop.swiggyUrl && (
              <a
                href={shop.swiggyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1 hover:text-accent"
              >
                <span>Swiggy</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {shop.zomatoUrl && (
              <a
                href={shop.zomatoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1 hover:text-accent"
              >
                <span>Zomato</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
