// Shop safety, shared by the kitchen and the server: numbers a baker blocked, and recent changes
// to where customers pay or message (UPI ID, UPI name, WhatsApp number). A change the baker did
// not make is the clearest sign that someone else got into their login.

export type SafetyField = 'upiId' | 'upiName' | 'whatsapp';

export interface ShopChange {
  id: number;
  field: SafetyField;
  /** ISO time of the change. */
  changedAt: string;
}

export interface ShopSafety {
  /** 10-digit numbers this shop does not take online orders or enquiries from. */
  blockedPhones: string[];
  /** Changes to payment and contact details in the last CHANGE_WARNING_DAYS days, newest first. */
  recentChanges: ShopChange[];
}

export const CHANGE_WARNING_DAYS = 7;

export const SAFETY_FIELD_LABEL: Record<SafetyField, string> = {
  upiId: 'UPI ID',
  upiName: 'UPI name',
  whatsapp: 'WhatsApp number',
};

const TIME_FORMAT = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
});

/** "Your UPI ID was changed on 19 Dec, 4:30 pm." for the newest change, or null for none. */
export function changeNoticeText(changes: ShopChange[]): string | null {
  const newest = changes[0];
  if (!newest) return null;
  const others = new Set(changes.map((c) => c.field));
  others.delete(newest.field);
  const also = [...others].map((f) => SAFETY_FIELD_LABEL[f]);
  const extra = also.length > 0 ? ` Your ${also.join(' and ')} also changed this week.` : '';
  return `Your ${SAFETY_FIELD_LABEL[newest.field]} was changed on ${TIME_FORMAT.format(new Date(newest.changedAt))}.${extra}`;
}

/** The ISO time CHANGE_WARNING_DAYS before `now`. */
export function changeWindowStart(now: Date): string {
  return new Date(now.getTime() - CHANGE_WARNING_DAYS * 24 * 60 * 60 * 1000).toISOString();
}
