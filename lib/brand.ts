/**
 * The platform's name and web address, in one place.
 *
 * The working name is "Bakeshelf", but it is not final and the domain is not bought yet, so the
 * pages show placeholders. To launch: change BRAND_NAME here and set NEXT_PUBLIC_ROOT_DOMAIN;
 * every page that names the platform reads these values.
 */
export const BRAND_NAME = '{PLATFORM}';

/** Shown where a web address goes until NEXT_PUBLIC_ROOT_DOMAIN is set. */
export const DOMAIN_PLACEHOLDER = '{DOMAIN}';

/** The domain bakers' personal links live under, e.g. "yourshop.<domain>". */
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
