import { BRAND_NAME } from '@/lib/brand';
import { matchRecord, namesMatch, type BakerFacts, type FssaiRecord } from '@/lib/fssai-match';
import { VerifierUnavailableError, type FssaiVerifier } from '@/lib/fssai-practice';
import type { FssaiAutoOutcome } from '@/lib/fssai';
import { toIstDateString } from '@/lib/lead-time';
import type { StoredFssaiCheck } from '@/lib/server/fssai';

// The automatic FSSAI check. A new number is looked up with the check service at once:
//   * it matches  -> approved on the spot (source "auto"), rechecked every 90 days;
//   * it doesn't  -> waits for the admin, with the reason and the record side by side;
//   * no answer   -> "checking": tried again when due (every 15 minutes, on the baker's page and
//                    by the daily job) and sent to the admin after a day without an answer.
// A recheck of an approved number only takes the badge away when FSSAI's record says the number
// is no longer active or no longer exists. An outage never takes a badge away.

export const RETRY_MINUTES = 15;
export const GIVE_UP_HOURS = 24;
export const RECHECK_DAYS = 90;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** One change to a stored check, written by the database adapter. */
export type AutoUpdate =
  | {
      kind: 'approved';
      provider: string;
      record: FssaiRecord;
      nameOnRecord: string;
      validTill: string | null;
      checkedAt: string;
      nextCheckAt: string;
      /** False on a recheck of a number the admin approved: it stays the admin's approval. */
      markAuto: boolean;
      /** Set when the admin should look at this approval when they have time (see LOOK_LATER_REASON). */
      lookLater?: string;
    }
  | {
      kind: 'review';
      provider: string | null;
      outcome: Exclude<FssaiAutoOutcome, 'match'>;
      reason: string;
      record: FssaiRecord | null;
      checkedAt: string;
    }
  | { kind: 'retry'; provider: string; attempts: number; nextCheckAt: string }
  | { kind: 'recheck_later'; nextCheckAt: string };

/** The submission a result was worked out for. A result is only saved while it is still current. */
export interface AutoCheckBasis {
  fssaiNumber: string;
  submittedAt: string;
  /** The status the result was worked out from, so an admin's approval made meanwhile is kept. */
  status?: StoredFssaiCheck['status'];
}

export interface AutoCheckDeps {
  /** null when no service is set up. */
  verifier: FssaiVerifier | null;
  /** Shop name, owner's account name(s) and area. The PIN code comes from the check itself. */
  bakerFacts(shopId: string): Promise<Omit<BakerFacts, 'pinCode'>>;
  /**
   * Saves the result, but only while the stored check is still `basis` (same number, same
   * submission). A newer submission made while the lookup ran is left alone.
   */
  applyAutoUpdate(shopId: string, update: AutoUpdate, basis?: AutoCheckBasis): Promise<void>;
  /** True when another shop already has this number sent in or approved. */
  numberUsedByAnotherShop?(shopId: string, fssaiNumber: string): Promise<boolean>;
  /**
   * Tells the platform admins that a number now waits for a hand check. Best effort: a failure is
   * logged, never passed on to the baker.
   */
  notifyReview?(shopId: string, fssaiNumber: string, reason: string): Promise<void>;
  now(): Date;
}

/**
 * Why a number waits for the admin when no check service is set up (FSSAI_VERIFY_PROVIDER and its
 * key). Such a number is looked up on its own once the service is back (see isAutoCheckDue).
 */
export const SERVICE_OFF_REASON =
  'Automatic checking was switched off when this number came in, so please check it by hand. It is tried again on its own once checking is back on.';

/** Tells the admins, never throwing: a lost email must not undo or block a saved check. */
export async function notifyAdmins(deps: AutoCheckDeps, shopId: string, fssaiNumber: string, reason: string): Promise<void> {
  if (!deps.notifyReview) return;
  try {
    await deps.notifyReview(shopId, fssaiNumber, reason);
  } catch (error) {
    console.error('[fssai-auto] could not tell the admins about a number to check', shopId, error);
  }
}

/**
 * Approved at once, but on the admin's look-later list: only the shop name matched FSSAI's record,
 * and a baker can choose any shop name, so a person glances at these when they have time.
 */
export const LOOK_LATER_REASON =
  'Approved automatically on the shop name only (not the owner’s Google name). Please look when you have time.';

/** Why a number that another shop already uses goes to the admin. */
export const NUMBER_IN_USE_REASON =
  `Another shop on ${BRAND_NAME} already uses this FSSAI number, so please check it by hand.`;

/** A stored check with the server-only fields the automatic check needs. */
export interface AutoCheckState extends StoredFssaiCheck {
  autoAttempts?: number;
  nextCheckAt?: string;
}

const iso = (ms: number) => new Date(ms).toISOString();

/** What to write after looking the number up (or failing to). Pure, so every path is tested. */
export function decideAutoUpdate(
  check: AutoCheckState,
  verifierId: string | null,
  answer: { record: FssaiRecord | null } | { unavailable: true },
  baker: BakerFacts,
  now: Date,
): AutoUpdate {
  const nowMs = now.getTime();
  const checkedAt = now.toISOString();
  const recheck = check.status === 'approved';

  if (!verifierId) {
    return {
      kind: 'review',
      provider: null,
      outcome: 'error',
      reason: SERVICE_OFF_REASON,
      record: null,
      checkedAt,
    };
  }

  if ('unavailable' in answer) {
    if (recheck) return { kind: 'recheck_later', nextCheckAt: iso(nowMs + DAY) };
    const waitedMs = nowMs - new Date(check.submittedAt).getTime();
    if (waitedMs >= GIVE_UP_HOURS * 60 * MINUTE) {
      return {
        kind: 'review',
        provider: verifierId,
        outcome: 'error',
        reason: 'The check service did not answer for a day, so please check this number by hand.',
        record: null,
        checkedAt,
      };
    }
    return {
      kind: 'retry',
      provider: verifierId,
      attempts: (check.autoAttempts ?? 0) + 1,
      nextCheckAt: iso(nowMs + RETRY_MINUTES * MINUTE),
    };
  }

  const { record } = answer;
  if (!record) {
    return {
      kind: 'review',
      provider: verifierId,
      outcome: 'not_found',
      reason: 'The check service found no such number on FSSAI’s record.',
      record: null,
      checkedAt,
    };
  }

  const today = toIstDateString(now);
  const match = matchRecord(record, baker, today);
  // On a recheck, a name or place difference was already accepted when it was approved; only a
  // number that stopped being active takes the badge away.
  const stillValid = record.status === 'active' && !(record.validTill && record.validTill < today);
  const approve = recheck ? stillValid : match.approve;
  if (!approve) {
    return {
      kind: 'review',
      provider: verifierId,
      outcome: 'mismatch',
      reason: (recheck ? match.problems.slice(0, 1) : match.problems).join(' '),
      record,
      checkedAt,
    };
  }

  const keptDate = check.validTill && check.validTill >= today ? check.validTill : null;
  // A recheck keeps the flag; a new approval is flagged when no name the baker can't change matched.
  const lookLater = recheck
    ? check.reviewReason
    : baker.trustedNames && !baker.trustedNames.some((n) => n.trim() && namesMatch(n, record.name))
      ? LOOK_LATER_REASON
      : undefined;
  return {
    kind: 'approved',
    provider: verifierId,
    record,
    nameOnRecord: recheck && check.nameOnRecord ? check.nameOnRecord : record.name,
    validTill: record.validTill ?? keptDate,
    checkedAt,
    nextCheckAt: iso(nowMs + RECHECK_DAYS * DAY),
    markAuto: !recheck || check.source === 'auto',
    ...(lookLater ? { lookLater } : {}),
  };
}

/** Looks the number up and saves the result. Never throws for a service problem. */
export async function runAutoCheck(deps: AutoCheckDeps, shopId: string, check: AutoCheckState): Promise<AutoUpdate> {
  const basis: AutoCheckBasis = { fssaiNumber: check.fssaiNumber, submittedAt: check.submittedAt, status: check.status };
  // A number another shop already holds is never approved automatically (audit finding 16), and
  // it is not looked up either, so it costs no check credit.
  if (check.status !== 'approved' && deps.numberUsedByAnotherShop && (await deps.numberUsedByAnotherShop(shopId, check.fssaiNumber))) {
    const update: AutoUpdate = {
      kind: 'review',
      provider: deps.verifier?.id ?? null,
      outcome: 'mismatch',
      reason: NUMBER_IN_USE_REASON,
      record: null,
      checkedAt: deps.now().toISOString(),
    };
    await deps.applyAutoUpdate(shopId, update, basis);
    await notifyAdmins(deps, shopId, check.fssaiNumber, update.reason);
    return update;
  }
  const facts = { ...(await deps.bakerFacts(shopId)), ...(check.pinCode ? { pinCode: check.pinCode } : {}) };
  const verifier = deps.verifier;
  let answer: { record: FssaiRecord | null } | { unavailable: true };
  if (!verifier) {
    answer = { unavailable: true };
  } else {
    try {
      answer = { record: await verifier.lookup(check.fssaiNumber, facts) };
    } catch (error) {
      if (!(error instanceof VerifierUnavailableError)) console.error('[fssai-auto] unexpected lookup error', error);
      else console.warn('[fssai-auto] check service unavailable', error.message);
      answer = { unavailable: true };
    }
  }
  const update = decideAutoUpdate(check, verifier?.id ?? null, answer, facts, deps.now());
  if (!verifier && check.status === 'approved') return update; // nothing to do: keep the badge
  await deps.applyAutoUpdate(shopId, update, basis);
  if (update.kind === 'review') await notifyAdmins(deps, shopId, check.fssaiNumber, update.reason);
  return update;
}

/**
 * A number waiting for the admin only because no check service was set up when it came in: no
 * service ever looked at it (rows from before Dec 28 have no reason at all). Numbers sent back by
 * the admin, or used by another shop, carry their own reason and stay with the admin.
 */
export function neverLookedUp(check: AutoCheckState): boolean {
  return (
    check.status === 'pending' &&
    !check.autoProvider &&
    (!check.reviewReason || check.reviewReason === SERVICE_OFF_REASON) &&
    (!check.autoOutcome || check.autoOutcome === 'error')
  );
}

/** True when the automatic check should run for this stored check now. */
export function isAutoCheckDue(check: AutoCheckState, now: Date): boolean {
  if (neverLookedUp(check)) return true;
  if (check.status === 'checking') return !check.nextCheckAt || check.nextCheckAt <= now.toISOString();
  if (check.status === 'approved') {
    const due = check.nextCheckAt ?? (check.checkedAt ? iso(new Date(check.checkedAt).getTime() + RECHECK_DAYS * DAY) : undefined);
    return Boolean(due && due <= now.toISOString());
  }
  return false;
}

export interface DueDeps extends AutoCheckDeps {
  /** Checks that are "checking", or approved and due a recheck (up to `limit`). */
  listDue(now: Date, limit: number): Promise<{ shopId: string; check: AutoCheckState }[]>;
}

export interface DueSummary {
  looked: number;
  approved: number;
  review: number;
  retry: number;
}

/** The daily job: retries and rechecks. Safe to run more than once. */
export async function runDueChecks(deps: DueDeps, limit = 50): Promise<DueSummary> {
  const now = deps.now();
  const summary: DueSummary = { looked: 0, approved: 0, review: 0, retry: 0 };
  for (const { shopId, check } of await deps.listDue(now, limit)) {
    if (!isAutoCheckDue(check, now)) continue;
    // Without a service only a "checking" number has anything to do (it goes to the admin).
    if (!deps.verifier && check.status !== 'checking') continue;
    summary.looked += 1;
    try {
      const update = await runAutoCheck(deps, shopId, check);
      if (update.kind === 'approved') summary.approved += 1;
      else if (update.kind === 'review') summary.review += 1;
      else summary.retry += 1;
    } catch (error) {
      console.error('[fssai-auto] could not save a check', shopId, error);
    }
  }
  return summary;
}
