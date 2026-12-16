import { dueReminder, formatDayMonthYear, markReminderSent } from '@/lib/fssai';
import { toIstDateString } from '@/lib/lead-time';

// Daily job (Vercel cron, see vercel.json): emails each baker 60, 30 and 7 days before their
// checked FSSAI number runs out. The badge on their page hides itself after that date anyway;
// the reminders give them time to renew and send the new certificate.

export interface ReminderCandidate {
  shopId: string;
  shopName: string;
  shopSlug: string;
  fssaiNumber: string;
  validTill: string;
  remindersSent: number[];
}

export interface ReminderEmail {
  to: string[];
  subject: string;
  text: string;
}

export type SendEmail = (email: ReminderEmail) => Promise<void>;

export interface ReminderDeps {
  listApproved(): Promise<ReminderCandidate[]>;
  ownerEmails(shopId: string): Promise<string[]>;
  /** null when no email service is set up (RESEND_API_KEY and FSSAI_REMINDER_FROM). */
  sendEmail: SendEmail | null;
  /** Records the reminders sent, only if valid_till is still the same (a newer approval resets them). */
  markSent(shopId: string, validTill: string, sent: number[]): Promise<void>;
  siteUrl: string;
  now(): Date;
}

export interface ReminderSummary {
  due: number;
  sent: number;
  failed: number;
  notConfigured: boolean;
}

/** The reminder text, written to the baker. */
export function reminderEmail(c: ReminderCandidate, days: number, siteUrl: string, brandName: string): Omit<ReminderEmail, 'to'> {
  const origin = siteUrl.replace(/\/+$/, '');
  const settings = origin ? `${origin}/s/${c.shopSlug}/kitchen` : 'your kitchen page';
  const ends = formatDayMonthYear(c.validTill);
  return {
    subject: `Your FSSAI registration ends on ${ends}`,
    text: [
      `Hi,`,
      ``,
      `The FSSAI number ${c.fssaiNumber} for ${c.shopName} is valid till ${ends}, which is about ${days} days away.`,
      `You can renew it on foscos.fssai.gov.in up to 180 days before that date.`,
      ``,
      `Once you have the renewed certificate, add it under Shop, then Settings, on your kitchen page:`,
      settings,
      ``,
      `Your shop page stops showing "FSSAI number checked" after ${ends} until the new one is checked.`,
      ``,
      `${brandName}`,
    ].join('\n'),
  };
}

/** Sends the reminders that are due today. Safe to run more than once a day. */
export async function runFssaiReminders(deps: ReminderDeps, brandName: string): Promise<ReminderSummary> {
  const today = toIstDateString(deps.now());
  const candidates = await deps.listApproved();
  const summary: ReminderSummary = { due: 0, sent: 0, failed: 0, notConfigured: deps.sendEmail === null };

  for (const c of candidates) {
    const days = dueReminder(c.validTill, today, c.remindersSent);
    if (days === null) continue;
    summary.due += 1;
    if (!deps.sendEmail) continue;
    try {
      const to = await deps.ownerEmails(c.shopId);
      if (to.length === 0) {
        summary.failed += 1;
        continue;
      }
      await deps.sendEmail({ to, ...reminderEmail(c, days, deps.siteUrl, brandName) });
      await deps.markSent(c.shopId, c.validTill, markReminderSent(days, c.remindersSent));
      summary.sent += 1;
    } catch (error) {
      console.error('[fssai-reminders] could not send', c.shopSlug, error);
      summary.failed += 1;
    }
  }
  return summary;
}

type Env = Record<string, string | undefined>;

/** Resend (resend.com) when RESEND_API_KEY and FSSAI_REMINDER_FROM are set; otherwise null. */
export function reminderSenderFromEnv(env: Env = process.env, fetchFn: typeof fetch = fetch): SendEmail | null {
  const key = env.RESEND_API_KEY?.trim();
  const from = env.FSSAI_REMINDER_FROM?.trim();
  if (!key || !from) return null;
  return async ({ to, subject, text }) => {
    const response = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Resend answered ${response.status}: ${detail.slice(0, 200)}`);
    }
  };
}
