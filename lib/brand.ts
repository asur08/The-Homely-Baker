/**
 * The platform's name and web address, in one place.
 * Brand identity from The Homely Baker Brand Kit (Canva DAHdliWr-TY, Sanzo Wada No. 243).
 */
export const BRAND_NAME = 'The Homely Baker';

/** Default root domain for baker order links when NEXT_PUBLIC_ROOT_DOMAIN is not overridden. */
export const DOMAIN_PLACEHOLDER = 'thehomelybaker.com';

/** The platform's public address when NEXT_PUBLIC_SITE_URL is not set. */
export const SITE_URL = 'https://www.thehomelybaker.com';

/** The platform's public address, without a trailing slash (for the sitemap, robots and link previews). */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || SITE_URL).replace(/\/$/, '');
}

/** The domain bakers' personal links live under, e.g. "yourshop.thehomelybaker.com". */
export function brandDomain(): string {
  return process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase() || DOMAIN_PLACEHOLDER;
}

/** A baker's order link as shown in examples on the landing page. */
export function sampleOrderLink(shop = 'yourshop'): string {
  return `${shop}.${brandDomain()}`;
}

/**
 * A wa.me link to the platform's own WhatsApp, for bakers with questions. Set
 * NEXT_PUBLIC_SUPPORT_WHATSAPP (with country code, e.g. +91 98470 12345); until then, null.
 */
export function supportWhatsAppUrl(text = 'Hi! I have a question about taking orders with one link.'): string | null {
  const digits = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const number = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
