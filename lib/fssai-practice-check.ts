import type { FssaiAdminRow } from '@/lib/fssai';
import { matchRecord, type BakerFacts } from '@/lib/fssai-match';
import { practiceVerifier, VerifierUnavailableError } from '@/lib/fssai-practice';
import { toIstDateString } from '@/lib/lead-time';

/**
 * Practice mode's automatic check, run in the browser on a number just sent: the same practice
 * service and the same matching rules as the server, so a preview shows every outcome.
 */
export async function practiceCheck(
  row: FssaiAdminRow,
  baker: BakerFacts,
  now: Date,
): Promise<FssaiAdminRow> {
  const facts = { ...baker, ...(row.pinCode ? { pinCode: row.pinCode } : {}) };
  try {
    const record = await practiceVerifier.lookup(row.fssaiNumber, facts);
    if (!record) {
      return { ...row, status: 'pending', autoOutcome: 'not_found', autoProvider: 'practice', reviewReason: 'The check service found no such number on FSSAI’s record.' };
    }
    const match = matchRecord(record, facts, toIstDateString(now));
    if (!match.approve) {
      return { ...row, status: 'pending', autoOutcome: 'mismatch', autoProvider: 'practice', autoRecord: record, reviewReason: match.problems.join(' ') };
    }
    return {
      ...row,
      status: 'approved',
      source: 'auto',
      nameOnRecord: record.name,
      validTill: record.validTill,
      checkedAt: now.toISOString(),
      autoOutcome: 'match',
      autoProvider: 'practice',
      autoRecord: record,
      reviewReason: undefined,
    };
  } catch (error) {
    if (!(error instanceof VerifierUnavailableError)) throw error;
    // Practice mode has no background job, so "service down" shows as checking until sent again.
    return { ...row, status: 'checking', autoOutcome: 'error', autoProvider: 'practice' };
  }
}
