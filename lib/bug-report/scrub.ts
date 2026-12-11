/**
 * Removes personal details from a problem report before it becomes a GitHub ticket, so the AI
 * investigator (and anyone reading the ticket) never sees them. It is a safety net, not a
 * promise: the form also asks people not to type their name or number.
 */
export const REMOVED = '[removed]';

/** Emails and UPI IDs (name@bank) look alike, and both go. */
const EMAIL_OR_UPI = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*/gi;
/** Indian mobile numbers, with or without +91 / 0 and with spaces or dashes in the usual places. */
const PHONE = /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g;
/** Card and Aadhaar style numbers written in groups of four. */
const GROUPED_ID = /(?<!\d)\d{4}[\s-]\d{4}[\s-]\d{4}(?:[\s-]\d{4})?(?!\d)/g;
/** Any other long run of digits (11 or more) that could be an account or ID number. */
const LONG_NUMBER = /(?<!\d)\d{11,}(?!\d)/g;

export function scrubText(text: string): string {
  return text
    .replace(EMAIL_OR_UPI, REMOVED)
    .replace(GROUPED_ID, REMOVED)
    .replace(PHONE, REMOVED)
    .replace(LONG_NUMBER, REMOVED);
}

/**
 * Keeps only the page part of an address. The query (order pages carry a secret `?k=` key) and
 * the order code in /order/<code> are dropped, because together they open a real order.
 */
export function scrubPagePath(raw: string): string {
  let path = raw.trim();
  try {
    path = new URL(path, 'https://report.invalid').pathname;
  } catch {
    return REMOVED;
  }
  path = path.replace(/\/order\/[^/]+/g, '/order/[code]');
  return scrubText(path).slice(0, 200) || '/';
}
