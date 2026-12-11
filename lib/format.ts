const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** Formats integer paise into rounded Indian Rupee display string (e.g. 65000 -> "₹650"). */
export function formatInr(paise: number): string {
  const rupees = Math.round(paise / 100);
  return inrFormatter.format(rupees);
}

const dayDateFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
});

/**
 * Shows an IST calendar day (`YYYY-MM-DD`) as "Fri 11 Dec". Data keeps the ISO string; this is
 * display only. Anything that is not such a date comes back unchanged.
 */
export function formatDayDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  // Noon IST sits far from midnight, so the day can never slip.
  const date = new Date(`${isoDate}T12:00:00+05:30`);
  if (Number.isNaN(date.getTime())) return isoDate;
  const parts = dayDateFormatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '';
  return `${pick('weekday')} ${pick('day')} ${pick('month')}`;
}
