import { matchRecord, type BakerFacts, type FssaiRecord } from '@/lib/fssai-match';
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

export interface AutoCheckDeps {
  /** null when no service is set up. */
  verifier: FssaiVerifier | null;
  /** Shop name, owner's account name(s) and area. The PIN code comes from the check itself. */
  bakerFacts(shopId: string): Promise<Omit<BakerFacts, 'pinCode'>>;
  applyAutoUpdate(shopId: string, update: AutoUpdate): Promise<void>;
  now(): Date;
}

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
      reason: 'Automatic checking is switched off, so please check this number by hand.',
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
  return {
    kind: 'approved',
    provider: verifierId,
    record,
    nameOnRecord: recheck && check.nameOnRecord ? check.nameOnRecord : record.name,
    validTill: record.validTill ?? keptDate,
    checkedAt,
    nextCheckAt: iso(nowMs + RECHECK_DAYS * DAY),
    markAuto: !recheck || check.source === 'auto',
  };
}

/** Looks the number up and saves the result. Never throws for a service problem. */
export async function runAutoCheck(deps: AutoCheckDeps, shopId: string, check: AutoCheckState): Promise<AutoUpdate> {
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
  await deps.applyAutoUpdate(shopId, update);
  return update;
}

/** True when the automatic check should run for this stored check now. */
export function isAutoCheckDue(check: AutoCheckState, now: Date): boolean {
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
    if (!deps.verifier && check.status === 'approved') continue;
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
