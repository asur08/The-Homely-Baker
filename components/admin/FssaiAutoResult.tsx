import type { FssaiAdminRow } from '@/lib/fssai';

const OUTCOME_TITLE: Record<NonNullable<FssaiAdminRow['autoOutcome']>, string> = {
  match: 'Matched automatically',
  mismatch: 'The automatic check found a difference',
  not_found: 'The automatic check found no such number',
  error: 'The check service could not answer',
};

/**
 * What the automatic check found, beside what the shop told us, so the admin can decide in one
 * look. Shown on rows that need the admin, and on approved rows as a record of what matched.
 */
export function FssaiAutoResult({ row }: { row: FssaiAdminRow }) {
  if (!row.autoOutcome) return null;
  const record = row.autoRecord;
  return (
    <div className="space-y-2 rounded-xl bg-bk-mint/40 p-3 text-sm" data-testid="fssai-auto-result">
      <p className="font-bold">
        {OUTCOME_TITLE[row.autoOutcome]}
        {row.autoProvider && <span className="font-normal text-bk-ink/70"> · {row.autoProvider}</span>}
      </p>
      {row.reviewReason && <p>{row.reviewReason}</p>}
      {record && (
        <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr_1fr]">
          <dt className="sr-only">Field</dt>
          <dd className="hidden font-bold sm:block" aria-hidden="true" />
          <dd className="hidden font-bold sm:block">FSSAI&apos;s record</dd>
          <dd className="hidden font-bold sm:block">This shop</dd>

          <dt className="font-bold">Name</dt>
          <dd>{record.name}</dd>
          <dd>{row.shopName}</dd>

          <dt className="font-bold">Place</dt>
          <dd>{[record.address, record.pinCode].filter(Boolean).join(' · ') || 'Not given'}</dd>
          <dd>{row.pinCode ? `PIN ${row.pinCode}` : 'No PIN given'}</dd>

          <dt className="font-bold">Status</dt>
          <dd>{record.statusText ?? record.status}</dd>
          <dd aria-hidden="true" />
        </dl>
      )}
    </div>
  );
}
