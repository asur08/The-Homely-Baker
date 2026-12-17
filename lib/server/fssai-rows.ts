import type { FssaiAutoOutcome, FssaiCheckSource, FssaiStatus } from '@/lib/fssai';
import type { FssaiRecord } from '@/lib/fssai-match';
import type { StoredFssaiCheck } from '@/lib/server/fssai';

// One fssai_checks row and how it reads as a stored check.

export interface CheckRow {
  shop_id: string;
  fssai_number: string;
  certificate_path: string | null;
  status: FssaiStatus;
  name_on_record: string | null;
  valid_till: string | null;
  checked_at: string | null;
  reject_reason: string | null;
  submitted_at: string;
  reminders_sent: number[] | null;
  check_source?: FssaiCheckSource | null;
  pin_code?: string | null;
  auto_provider?: string | null;
  auto_outcome?: FssaiAutoOutcome | null;
  auto_record?: FssaiRecord | null;
  review_reason?: string | null;
  auto_attempts?: number | null;
  next_check_at?: string | null;
}

export function fail(what: string, error: { message: string }): never {
  throw new Error(`${what} failed: ${error.message}`);
}

export function checkFromRow(row: CheckRow): StoredFssaiCheck {
  return {
    fssaiNumber: row.fssai_number,
    status: row.status,
    hasCertificate: Boolean(row.certificate_path),
    ...(row.certificate_path ? { certificatePath: row.certificate_path } : {}),
    ...(row.name_on_record ? { nameOnRecord: row.name_on_record } : {}),
    ...(row.valid_till ? { validTill: row.valid_till } : {}),
    ...(row.checked_at ? { checkedAt: row.checked_at } : {}),
    ...(row.reject_reason ? { rejectReason: row.reject_reason } : {}),
    submittedAt: row.submitted_at,
    ...(row.pin_code ? { pinCode: row.pin_code } : {}),
    ...(row.check_source ? { source: row.check_source } : {}),
    ...(row.review_reason ? { reviewReason: row.review_reason } : {}),
    ...(row.auto_outcome ? { autoOutcome: row.auto_outcome } : {}),
    ...(row.auto_record ? { autoRecord: row.auto_record } : {}),
    ...(row.auto_provider ? { autoProvider: row.auto_provider } : {}),
    ...(row.auto_attempts ? { autoAttempts: row.auto_attempts } : {}),
    ...(row.next_check_at ? { nextCheckAt: row.next_check_at } : {}),
  };
}
