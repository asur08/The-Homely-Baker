import { toIstDateString } from '@/lib/lead-time';
import type { ShopConfig, ShopOffer } from '@/lib/types';

/** The link when it is a plain https or http web address, else null (never javascript: or data:). */
export function safeWebUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Builds the direct Google Write-a-Review URL from Place ID when available, else configured review/Maps link.
 */
export function buildGoogleReviewUrl(
  shop: Pick<ShopConfig, 'googlePlaceId' | 'googleReviewUrl' | 'mapsUrl'>,
): string | null {
  if (shop.googlePlaceId) {
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(shop.googlePlaceId)}`;
  }
  return safeWebUrl(shop.googleReviewUrl) ?? safeWebUrl(shop.mapsUrl);
}

/**
 * Resolves the shop's Instagram profile URL cleanly from explicit instagramUrl or @handle.
 */
export function getInstagramUrl(
  shop: Pick<ShopConfig, 'instagram' | 'instagramUrl'>,
): string | null {
  if (shop.instagramUrl) return safeWebUrl(shop.instagramUrl);
  if (!shop.instagram) return null;
  const handle = shop.instagram.replace(/^@/, '').trim();
  return handle ? `https://www.instagram.com/${encodeURIComponent(handle)}/` : null;
}

/**
 * Filters offers that are active, marked for Hero display, and not past their expiry date (IST).
 */
export function filterHeroActiveOffers(offers: ShopOffer[], todayIst = toIstDateString(new Date())): ShopOffer[] {
  return offers.filter(
    (offer) =>
      offer.active &&
      offer.showInHero &&
      (!offer.expiresAt || offer.expiresAt >= todayIst),
  );
}
