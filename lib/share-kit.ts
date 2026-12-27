import { buildGoogleReviewUrl } from '@/lib/google-reviews';
import type { ShopConfig } from '@/lib/types';
import { siteUrl } from '@/lib/brand';

export interface LinkEnv {
  /** Where the platform runs, e.g. https://thehomelybaker.com (NEXT_PUBLIC_SITE_URL). */
  siteUrl: string;
  /** When set, shops get personal links: https://<slug>.<rootDomain> (NEXT_PUBLIC_ROOT_DOMAIN). */
  rootDomain: string | null;
}

/**
 * Reads the link settings from the environment, falling back to the current page's origin in the
 * browser and to the main site's address on the server (so Google never sees a localhost link).
 */
export function linkEnvFromProcess(): LinkEnv {
  const fallback = typeof window === 'undefined' ? siteUrl() : window.location.origin;
  return {
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || fallback,
    rootDomain: process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase() || null,
  };
}

/** The link a baker shares: their personal link when configured, else <site>/s/<slug>. */
export function shopLink(slug: string, env: LinkEnv = linkEnvFromProcess()): string {
  if (env.rootDomain) return `https://${slug}.${env.rootDomain}`;
  return `${env.siteUrl.replace(/\/+$/, '')}/s/${slug}`;
}

export const instagramBioText = (link: string): string => `Order cakes 👉 ${link}`;

export interface QuickReply {
  label: string;
  text: string;
}

/** Ready-made WhatsApp messages for the baker to copy. */
export function quickReplies(
  shop: Pick<ShopConfig, 'name' | 'googlePlaceId' | 'googleReviewUrl' | 'mapsUrl'>,
  link: string,
): QuickReply[] {
  const replies: QuickReply[] = [
    { label: 'Menu & order link', text: `Here's my menu & order link 👉 ${link}` },
    {
      label: 'Pre-orders open',
      text: `Pre-orders are open at ${shop.name}! Pick your bakes and a pickup time here 👉 ${link}`,
    },
  ];
  const reviewUrl = shop.googlePlaceId || shop.googleReviewUrl ? buildGoogleReviewUrl(shop) : null;
  if (reviewUrl) {
    replies.push({
      label: 'Ask for a review',
      text: `Thank you for ordering from ${shop.name}! If you enjoyed it, please leave us a review: ${reviewUrl}`,
    });
  }
  return replies;
}
