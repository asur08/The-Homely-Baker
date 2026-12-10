/**
 * Normalizes an Indian mobile input to its 10-digit local number.
 * Strips non-digits, then drops a leading `91` (12 digits) or `0` (11 digits).
 * Unrecognised input is returned as bare digits so validation can report it.
 */
export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

/** Returns `91` + 10 digits for an Indian mobile, otherwise the digits unchanged. */
export function toWhatsAppNumber(raw: string): string {
  const local = normalizeIndianPhone(raw);
  return local.length === 10 ? `91${local}` : local;
}
