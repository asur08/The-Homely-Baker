import Link from 'next/link';
import { Clock, ExternalLink, MapPin, Phone, Star } from 'lucide-react';
import { InstagramIcon } from '@/components/ui/BrandIcons';
import { formatTime12h } from '@/lib/format';
import { getInstagramUrl } from '@/lib/google-reviews';
import type { ShopConfig, ShopCopy } from '@/lib/types';
import { BRAND_NAME, siteUrl } from '@/lib/brand';
import { isLiveMode } from '@/lib/repo';
import type { FssaiBadgeInfo } from '@/lib/fssai';
import { FssaiBadge } from '@/components/site/FssaiBadge';
import { DemoFssaiBadge } from '@/components/site/DemoFssaiBadge';

interface FooterProps {
  shop: ShopConfig;
  copy: ShopCopy;
  /** "FSSAI number checked" (live mode, approved and not past its date), else null. */
  fssaiBadge?: FssaiBadgeInfo | null;
}

/**
 * Dark ink storefront footer with quick links, FSSAI details, Google rating, and clipped wordmark.
 */
export function Footer({ shop, copy, fssaiBadge = null }: FooterProps) {
  const base = `/s/${shop.slug}`;
  const igHref = getInstagramUrl(shop);
  const waDigits = shop.whatsapp.replace(/\D/g, '');
  const displayPhone =
    waDigits.length === 12 && waDigits.startsWith('91')
      ? `+91 ${waDigits.slice(2, 7)} ${waDigits.slice(7)}`
      : `+${waDigits}`;

  return (
    <footer className="overflow-hidden bg-ink text-cream">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="space-y-3 md:col-span-5">
          <p className="font-display text-xl font-bold text-cream">{shop.name}</p>
          <p className="max-w-sm text-sm leading-relaxed text-cream/75">{shop.tagline}</p>
          {/* The UPI ID shows on the order page after an order, not to every visitor (plan F3). */}
          {fssaiBadge ? <FssaiBadge badge={fssaiBadge} /> : !isLiveMode() && <DemoFssaiBadge slug={shop.slug} />}
          {shop.googleRating && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-cream/10 px-3 py-1 text-xs font-semibold text-primary">
              <Star className="h-3.5 w-3.5 fill-current" />
              <span>
                {shop.googleRating.value} ({shop.googleRating.count} reviews)
              </span>
            </p>
          )}
        </div>

        <div className="space-y-2 text-sm md:col-span-4">
          <p className="font-heading text-xs font-bold tracking-wider text-primary uppercase">
            Visit &amp; Hours
          </p>
          <p className="flex items-start gap-2 text-cream/85">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>{shop.address}</span>
          </p>
          <div className="flex items-start gap-2 text-cream/85">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p>{shop.hours}</p>
              <p className="text-xs text-cream/70">
                Same-day orders close at {formatTime12h(shop.sameDayCutoff)} IST
              </p>
            </div>
          </div>
          {/* A sample storefront (lib/baker-demos.ts) has no real number to show. */}
          {!shop.demo && (
            <p className="flex items-center gap-2 text-cream/85">
              <Phone className="h-4 w-4 shrink-0 text-primary" />
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center hover:text-primary"
              >
                {displayPhone}
              </a>
            </p>
          )}
          {igHref && shop.instagram && (
            <p className="flex items-center gap-2 text-cream/85">
              <InstagramIcon className="h-4 w-4 shrink-0 text-primary" />
              <a
                href={igHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 hover:text-primary"
              >
                <span>{shop.instagram}</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
            </p>
          )}
          <a
            href={shop.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="space-y-2.5 text-sm md:col-span-3">
          <p className="font-heading text-xs font-bold tracking-wider text-primary uppercase">
            Quick Links
          </p>
          <ul className="text-cream/85">
            <li>
              <Link href={base} className="inline-flex min-h-11 items-center hover:text-primary">
                Storefront home
              </Link>
            </li>
            <li>
              <Link href={`${base}/menu`} className="inline-flex min-h-11 items-center hover:text-primary">
                Pre-order menu
              </Link>
            </li>
            <li>
              <Link href={`${base}/custom`} className="inline-flex min-h-11 items-center hover:text-primary">
                Custom cake enquiry
              </Link>
            </li>
            {/* Customers never need the baker's kitchen link on a real shop (design audit F14). */}
            {!isLiveMode() && (
              <li>
                <Link href={`${base}/kitchen`} className="inline-flex min-h-11 items-center hover:text-primary">
                  Kitchen board
                </Link>
              </li>
            )}
            <li>
              <Link href={`${base}/report`} className="inline-flex min-h-11 items-center hover:text-primary">
                Report a problem
              </Link>
            </li>
            <li>
              <Link href="/explore" className="inline-flex min-h-11 items-center hover:text-primary">
                Discover more bakers on {BRAND_NAME}
              </Link>
            </li>
            <li>
              {/* A full address: on a personal link (amma.<root>) "/" would be the shop itself. */}
              <a href={`${siteUrl()}/`} className="inline-flex min-h-11 items-center hover:text-primary">
                Made with {BRAND_NAME}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-4 text-xs text-cream/70 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          {shop.fssai.trim() && <p className="font-semibold text-cream/90">FSSAI licence no. {shop.fssai}</p>}
          <p>{copy.footerNote}</p>
        </div>
      </div>

      {/* Decoration only: the name is drawn by CSS from data-name, so screen readers and
          contrast checkers skip it (design audit F10). */}
      <p
        aria-hidden="true"
        data-name={shop.name}
        className="font-display pointer-events-none mx-auto -mb-3 max-w-6xl truncate px-4 text-center text-[clamp(3rem,12vw,9rem)] leading-[0.82] font-extrabold tracking-tight text-cream/12 select-none before:content-[attr(data-name)] sm:-mb-6"
      />
    </footer>
  );
}
