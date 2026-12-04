import Link from 'next/link';
import { Clock, ExternalLink, MapPin, Phone } from 'lucide-react';
import type { ShopConfig, ShopCopy } from '@/lib/types';

interface FooterProps {
  shop: ShopConfig;
  copy: ShopCopy;
}

/**
 * Config-driven storefront footer displaying address, hours, quick links, and FSSAI registration.
 */
export function Footer({ shop, copy }: FooterProps) {
  const base = `/s/${shop.slug}`;

  return (
    <footer className="border-t border-ink/10 bg-butter/45 text-ink">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-12">
        <div className="space-y-3 md:col-span-5">
          <p className="font-display text-xl font-semibold text-ink">{shop.name}</p>
          <p className="max-w-sm text-sm leading-relaxed text-ink/75">{shop.tagline}</p>
          <p className="text-xs font-medium text-ink/65">
            UPI: <span className="font-semibold text-ink">{shop.upiId}</span>
          </p>
        </div>

        <div className="space-y-2.5 text-sm md:col-span-4">
          <p className="font-heading text-xs font-bold tracking-wider text-ink/60 uppercase">
            Visit &amp; Hours
          </p>
          <p className="flex items-start gap-2 text-ink/85">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{shop.address}</span>
          </p>
          <p className="flex items-center gap-2 text-ink/85">
            <Clock className="h-4 w-4 shrink-0 text-accent" />
            <span>{shop.hours}</span>
          </p>
          <p className="flex items-center gap-2 text-ink/85">
            <Phone className="h-4 w-4 shrink-0 text-accent" />
            <span>+{shop.whatsapp.replace(/\D/g, '')}</span>
          </p>
          <a
            href={shop.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-accent hover:underline"
          >
            <span>Open in Google Maps</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="space-y-2.5 text-sm md:col-span-3">
          <p className="font-heading text-xs font-bold tracking-wider text-ink/60 uppercase">
            Quick Links
          </p>
          <ul className="space-y-1.5 text-ink/85">
            <li>
              <Link href={base} className="hover:text-accent">
                Storefront home
              </Link>
            </li>
            <li>
              <Link href={`${base}/menu`} className="hover:text-accent">
                Pre-order menu
              </Link>
            </li>
            <li>
              <Link href={`${base}/custom`} className="hover:text-accent">
                Custom cake enquiry
              </Link>
            </li>
            <li>
              <Link href={`${base}/kitchen`} className="hover:text-accent">
                Kitchen board
              </Link>
            </li>
            <li>
              <Link href="/" className="hover:text-accent">
                {'{PLATFORM}'} overview
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ink/10 bg-cream/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-4 text-xs text-ink/70 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-semibold text-ink/85">{shop.fssai}</p>
          <p>{copy.footerNote}</p>
        </div>
      </div>
    </footer>
  );
}
