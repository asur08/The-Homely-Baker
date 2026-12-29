import { daysUntil, formatDayMonthYear, isCheckCurrent, type FssaiCheck } from '@/lib/fssai';

// Going live. A baker can set up their whole shop without an FSSAI number, but the shop only
// goes live (a link customers can open, and orders) once the number matches FSSAI's record.
// Until then the baker sees a private preview, and the kitchen shows what is left to do.
// The server makes the same call from fssai_checks (see isShopLive in lib/server), so hiding a
// button is never the only thing that stops a sale.

/**
 * Where a shop stands on the way to going live:
 * - no_number: the baker skipped the FSSAI step and has not sent a number yet
 * - checking: the check service has not answered yet (we try again on our own)
 * - review: our team is checking the number by hand
 * - rejected: the number did not match; the baker needs to fix it
 * - expired: it was checked, but its valid-till date has passed (sales pause)
 * - expiring: live, but the number runs out within EXPIRY_WARNING_DAYS
 * - live: checked and current
 */
export type GoLiveStage = 'no_number' | 'checking' | 'review' | 'rejected' | 'expired' | 'expiring' | 'live';

/** A shop just made at sign-up: its stage, or 'send_failed' when the number could not be sent for checking. */
export type MadeShopStage = GoLiveStage | 'send_failed';

/** Days before the valid-till date when the kitchen starts asking for the renewed number. */
export const EXPIRY_WARNING_DAYS = 30;

export interface GoLiveState {
  stage: GoLiveStage;
  /** Customers can open the shop link and order. */
  live: boolean;
  /** Days left before the number runs out (expiring only). */
  daysLeft?: number;
}

/** The shop's stage from its FSSAI check (null = none sent) on `today` (IST `YYYY-MM-DD`). */
export function goLiveState(check: Pick<FssaiCheck, 'status' | 'validTill'> | null, today: string): GoLiveState {
  if (!check) return { stage: 'no_number', live: false };
  if (check.status === 'checking') return { stage: 'checking', live: false };
  if (check.status === 'pending') return { stage: 'review', live: false };
  if (check.status === 'rejected') return { stage: 'rejected', live: false };
  if (!isCheckCurrent(check, today)) return { stage: 'expired', live: false };
  if (check.validTill) {
    const daysLeft = daysUntil(check.validTill, today);
    if (daysLeft <= EXPIRY_WARNING_DAYS) return { stage: 'expiring', live: true, daysLeft };
  }
  return { stage: 'live', live: true };
}

export interface GoLiveMessage {
  title: string;
  body: string;
  /** Label of the button that opens the FSSAI card, or null when there is nothing to do. */
  action: string | null;
}

/** What the kitchen banner says at each stage (null when there is nothing to say). */
export function goLiveMessage(
  state: GoLiveState,
  check: Pick<FssaiCheck, 'validTill' | 'rejectReason'> | null,
): GoLiveMessage | null {
  switch (state.stage) {
    case 'no_number':
      return {
        title: 'Add your FSSAI number to go live',
        body: 'Your shop is set up, and only you can see it for now. Once your FSSAI number is checked, you get your shop link to share and customers can order.',
        action: 'Add FSSAI number',
      };
    case 'checking':
      return {
        title: 'We’re checking your FSSAI number',
        body: 'FSSAI’s record didn’t answer yet, so we’ll keep trying on our own. Your shop goes live as soon as the number is checked.',
        action: null,
      };
    case 'review':
      return {
        title: 'Our team is checking your FSSAI number',
        body: 'We couldn’t match it automatically, so we’re checking it by hand, usually within a day. Your shop goes live as soon as it’s checked.',
        action: null,
      };
    case 'rejected':
      return {
        title: 'Your FSSAI number needs a fix',
        body: `We couldn’t match it with FSSAI’s record${check?.rejectReason ? `: ${check.rejectReason}` : '.'} Please send it again to go live.`,
        action: 'Fix FSSAI number',
      };
    case 'expired':
      return {
        title: 'Your FSSAI number has run out',
        body: `It was valid till ${formatDayMonthYear(check?.validTill ?? '')}, so online orders are paused. Send your renewed number to open your shop again.`,
        action: 'Send renewed number',
      };
    case 'expiring':
      return {
        title: `Your FSSAI number runs out in ${state.daysLeft} day${state.daysLeft === 1 ? '' : 's'}`,
        body: `It is valid till ${formatDayMonthYear(check?.validTill ?? '')}. Renew it on FoSCoS and send the new number, so your orders don’t pause.`,
        action: 'Send renewed number',
      };
    case 'live':
      return null;
  }
}

/** Fired in the browser after the baker sends an FSSAI number, so banners and the Share tab update. */
export const FSSAI_CHANGED_EVENT = 'fssai-check-changed';

/**
 * Who may see a shop's pages: everyone once it is live; only its own staff (a private preview)
 * before that; nobody else. Practice (demo) mode has no FSSAI records, so its sample shops are open.
 */
/** 'demo': a sample storefront made for outreach (lib/baker-demos.ts): open to look at, never takes orders. */
export type StorefrontAccess = 'open' | 'owner_preview' | 'demo' | 'closed';

export function storefrontAccess(input: {
  liveMode: boolean;
  verified: boolean;
  isStaff: boolean;
  demo?: boolean;
}): StorefrontAccess {
  if (input.demo) return 'demo';
  if (!input.liveMode || input.verified) return 'open';
  return input.isStaff ? 'owner_preview' : 'closed';
}
