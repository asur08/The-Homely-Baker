import Link from 'next/link';
import { ExternalLink, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { ShopConfig, ShopCopy } from '@/lib/types';

interface DealsAndAppsProps {
  shop: ShopConfig;
  copy: ShopCopy;
}

/**
 * Delivery zone summary, instant-delivery app links, and pre-order vs. custom CTA strip.
 */
export function DealsAndApps({ shop, copy }: DealsAndAppsProps) {
  const waDigits = shop.whatsapp.replace(/\D/g, '');
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${shop.name}, I would like to ask about today's counter stock.`)}`;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid gap-8 rounded-[var(--radius-modal)] border border-ink/10 bg-primary/45 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
        <div className="space-y-4 lg:col-span-7">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1 text-xs font-semibold text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{shop.area} pickup &amp; scheduled delivery</span>
          </div>

          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {copy.dealsTitle}
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-ink/80 sm:text-base">
            {copy.dealsSubtitle}
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {shop.deliveryZones.map((zone) => (
              <span
                key={zone.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-cream px-3 py-1 text-xs font-medium text-ink"
              >
                <MapPin className="h-3 w-3 text-accent" />
                <span>
                  {zone.label} · {formatInr(zone.feePaise)}
                </span>
              </span>
            ))}
          </div>

          <p className="text-xs text-ink/70">
            Delivery minimum: {formatInr(shop.minDeliveryOrderPaise)} · Counter pickup has no minimum.
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-ink/10 bg-cream p-5 lg:col-span-5">
          <Link
            href={`/s/${shop.slug}/menu`}
            className="inline-flex items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-transform duration-200 hover:-translate-y-0.5"
          >
            Pre-order for pickup or delivery
          </Link>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 bg-butter/60 px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-butter"
          >
            <MessageCircle className="h-4 w-4 text-accent" />
            <span>Ask counter on WhatsApp</span>
          </a>

          {(shop.swiggyUrl || shop.zomatoUrl) && (
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs font-semibold text-ink/75">
              {shop.swiggyUrl && (
                <a
                  href={shop.swiggyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-accent"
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
                  className="inline-flex items-center gap-1 hover:text-accent"
                >
                  <span>Zomato</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
