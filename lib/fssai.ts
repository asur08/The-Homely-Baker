import { z } from 'zod';
import { addDaysToDateString } from '@/lib/lead-time';

// FSSAI number checks, step 1: the baker sends their number and certificate, the platform team
// checks the number by hand on FSSAI's own lookup and records the name and valid-till date. The
// shop page then shows "FSSAI number checked" until that date. Wording matters: we checked the
// number against FSSAI's record; we do not certify food safety, and we never show FSSAI's logo.

/** FSSAI's own public lookup, where the admin checks a number by hand. */
export const FOSCOS_LOOKUP_URL = 'https://foscos.fssai.gov.in/';

export const FSSAI_CERTIFICATE_BUCKET = 'fssai-certificates';

/** What the private bucket accepts (it also enforces these itself). */
export const CERTIFICATE_TYPES = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;
export type CertificateType = keyof typeof CERTIFICATE_TYPES;
export const CERTIFICATE_MAX_BYTES = 5 * 1024 * 1024;

/** Email reminders before the valid-till date, in days. */
export const REMINDER_DAYS = [60, 30, 7] as const;

export type FssaiStatus = 'pending' | 'approved' | 'rejected';

/** The baker's own view of their check (never includes the file's storage path). */
export interface FssaiCheck {
  fssaiNumber: string;
  status: FssaiStatus;
  hasCertificate: boolean;
  nameOnRecord?: string;
  validTill?: string;
  checkedAt?: string;
  rejectReason?: string;
  submittedAt: string;
}

/** What the public shop page shows: only number, name and dates. */
export interface FssaiBadgeInfo {
  fssaiNumber: string;
  nameOnRecord: string;
  validTill: string;
  checkedAt: string;
}

/** One row on the admin screen. */
export interface FssaiAdminRow extends FssaiCheck {
  shopId: string;
  shopSlug: string;
  shopName: string;
}

const FSSAI_NUMBER_RE = /^[12]\d{13}$/;

/** Digits only, so "2 1234 5678 90123" and "21234567890123" are the same number. */
export function normalizeFssaiNumber(raw: string): string {
  return raw.replace(/\D/g, '');
}

/** null when the number looks right, else a message the baker can act on. */
export function fssaiNumberError(raw: string): string | null {
  const digits = normalizeFssaiNumber(raw);
  if (digits.length !== 14) return 'An FSSAI number has 14 digits.';
  if (!FSSAI_NUMBER_RE.test(digits)) {
    return 'An FSSAI number starts with 1 (licence) or 2 (basic registration).';
  }
  return null;
}

/** "Licence" (starts with 1) or "Basic registration" (starts with 2), by format only. */
export function fssaiKind(number: string): 'Licence' | 'Basic registration' | 'Unknown' {
  const digits = normalizeFssaiNumber(number);
  if (digits.startsWith('1')) return 'Licence';
  if (digits.startsWith('2')) return 'Basic registration';
  return 'Unknown';
}

export const FssaiNumberSchema = z
  .string()
  .transform(normalizeFssaiNumber)
  .refine((v) => fssaiNumberError(v) === null, { message: 'Please check the FSSAI number: 14 digits, starting with 1 or 2.' });

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True when an approved check still counts on `today` (IST `YYYY-MM-DD`): valid through the end of its date. */
export function isBadgeCurrent(validTill: string | undefined, today: string): boolean {
  return Boolean(validTill && ISO_DATE.test(validTill) && validTill >= today);
}

/**
 * null when the valid-till date the admin typed makes sense: a real date, not before today,
 * and at most 6 years ahead (FSSAI issues 1 to 5 years).
 */
export function validTillError(validTill: string, today: string): string | null {
  if (!ISO_DATE.test(validTill) || Number.isNaN(new Date(`${validTill}T00:00:00Z`).getTime())) {
    return 'Enter the valid-till date from the FSSAI record.';
  }
  const [y, m, d] = validTill.split('-').map(Number);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return 'That date does not exist.';
  if (validTill < today) return 'That date has passed, so the number is no longer valid.';
  if (validTill > addDaysToDateString(today, 6 * 366)) return 'That date is too far ahead. Please check it.';
  return null;
}

/** Whole days from `today` to `validTill` (both IST `YYYY-MM-DD`); negative once it has passed. */
export function daysUntil(validTill: string, today: string): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(validTill) - toUtc(today)) / 86_400_000);
}

/**
 * Which reminder (60, 30 or 7 days before) is due today, or null. Only the most urgent unsent one
 * is sent, so a check approved 20 days before its end gets one "30 days" mail, not two.
 */
export function dueReminder(validTill: string, today: string, sent: readonly number[]): number | null {
  const left = daysUntil(validTill, today);
  if (left < 0) return null;
  const due = [...REMINDER_DAYS].sort((a, b) => a - b).find((t) => left <= t);
  if (due === undefined || sent.includes(due)) return null;
  return due;
}

/** After sending the reminder for `days`, the larger ones count as sent too. */
export function markReminderSent(days: number, sent: readonly number[]): number[] {
  return [...new Set([...sent, ...REMINDER_DAYS.filter((t) => t >= days)])].sort((a, b) => b - a);
}

const monthYear = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const dayMonthYear = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

/** "Mar 2028" for a `YYYY-MM-DD` date. */
export function formatMonthYear(isoDate: string): string {
  return ISO_DATE.test(isoDate) ? monthYear.format(new Date(`${isoDate}T12:00:00+05:30`)) : isoDate;
}

/** "16 Dec 2026" for a date or a timestamp (shown in IST). */
export function formatDayMonthYear(value: string): string {
  const date = ISO_DATE.test(value) ? new Date(`${value}T12:00:00+05:30`) : new Date(value);
  return Number.isNaN(date.getTime()) ? value : dayMonthYear.format(date);
}

/** The badge line, e.g. "FSSAI number checked · Valid till Mar 2028 · Checked 16 Dec 2026". */
export function badgeLine(badge: FssaiBadgeInfo): string {
  return `FSSAI number checked · Valid till ${formatMonthYear(badge.validTill)} · Checked ${formatDayMonthYear(badge.checkedAt)}`;
}

/** The file name a certificate is stored under: shops/<shop id>/<random>.<ext>. */
export function certificatePath(shopId: string, randomId: string, type: CertificateType): string {
  return `shops/${shopId}/${randomId}.${CERTIFICATE_TYPES[type]}`;
}

/** True when `path` is a certificate path for this shop (so a baker can't claim someone else's file). */
export function isCertificatePathOf(shopId: string, path: string): boolean {
  const escaped = shopId.replace(/[^0-9a-f-]/gi, '');
  return new RegExp(`^shops/${escaped}/[0-9a-f-]{36}\\.(pdf|jpg|png|webp)$`, 'i').test(path) && escaped === shopId;
}

/** Comma-separated PLATFORM_ADMIN_EMAILS, lower-cased. */
export function platformAdminEmails(env: Record<string, string | undefined> = process.env): string[] {
  return (env.PLATFORM_ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes('@'));
}

/** True when this signed-in email is one of the platform admins. */
export function isPlatformAdminEmail(email: string | undefined, env: Record<string, string | undefined> = process.env): boolean {
  if (!email) return false;
  return platformAdminEmails(env).includes(email.trim().toLowerCase());
}
