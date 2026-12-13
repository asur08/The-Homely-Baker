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

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const TIME_HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Formats 24-hour `HH:mm` into 12-hour `h:mm AM/PM` (e.g. `"18:00"` -> `"6:00 PM"`). */
export function formatTime12h(hhmm: string): string {
  const match = TIME_HHMM_RE.exec(hhmm.trim());
  if (!match) return hhmm;
  const h24 = Number(match[1]);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const period = h24 >= 12 ? 'PM' : 'AM';
  return `${h12}:${match[2]} ${period}`;
}

/**
 * Formats shop opening/closing times and closed weekday indices (0=Sun..6=Sat) into
 * human-readable operating hours (e.g. `"Tue–Sun, 10:30 AM – 8:30 PM (Mon closed)"`).
 */
export function formatOperatingHours(openTime: string, closeTime: string, closedDays: number[]): string {
  const range = `${formatTime12h(openTime)} – ${formatTime12h(closeTime)}`;
  const closedSet = new Set(closedDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6));
  if (closedSet.size === 0) return `Every day, ${range}`;
  if (closedSet.size === 7) return 'Closed all week';

  const sortedClosed = [...closedSet].sort((a, b) => a - b);
  const closedList = sortedClosed.map((d) => SHORT_DAYS[d]).join(', ');
  const firstClosed = sortedClosed[0];
  const openInOrder: number[] = [];
  for (let i = 1; i <= 7; i++) {
    const day = (firstClosed + i) % 7;
    if (!closedSet.has(day)) openInOrder.push(day);
  }
  const isContiguous = openInOrder.every((d, idx) => idx === 0 || d === (openInOrder[idx - 1] + 1) % 7);
  if (isContiguous && openInOrder.length >= 2) {
    const openSpan = `${SHORT_DAYS[openInOrder[0]]}–${SHORT_DAYS[openInOrder[openInOrder.length - 1]]}`;
    return `${openSpan}, ${range} (${closedList} closed)`;
  }
  return `${range} (${closedList} closed)`;
}

/** Validates operating hours & same-day cut-off, returning an error message or null. */
export function operatingHoursError(openTime: string, closeTime: string, sameDayCutoff: string): string | null {
  if (!TIME_HHMM_RE.test(openTime)) return 'Enter a valid opening time';
  if (!TIME_HHMM_RE.test(closeTime)) return 'Enter a valid closing time';
  if (!TIME_HHMM_RE.test(sameDayCutoff)) return 'Enter a valid same-day cut-off time';
  if (openTime >= closeTime) return 'Closing time must be after opening time';
  if (sameDayCutoff > closeTime) return 'Same-day cut-off cannot be after closing time';
  return null;
}
