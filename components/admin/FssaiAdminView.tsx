'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, FileText } from 'lucide-react';
import {
  FOSCOS_LOOKUP_URL,
  fssaiKind,
  formatDayMonthYear,
  formatMonthYear,
  isBadgeCurrent,
  type FssaiAdminRow,
  type FssaiStatus,
} from '@/lib/fssai';
import { getFssaiAdminClient } from '@/lib/fssai-client';
import { toIstDateString } from '@/lib/lead-time';
import { FssaiAutoResult } from '@/components/admin/FssaiAutoResult';

const field = 'w-full rounded-xl border border-bk-ink/20 bg-white px-3 py-2.5 text-base';
const primary = 'inline-flex min-h-11 items-center justify-center rounded-full bg-bk-ink px-5 text-sm font-bold text-white disabled:opacity-50';
const quiet = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-bk-ink/20 bg-white px-4 text-sm font-bold';

const GROUPS: { status: FssaiStatus; title: string; empty: string }[] = [
  { status: 'pending', title: 'Needs your check', empty: 'Nothing needs you.' },
  { status: 'checking', title: 'Waiting for the check service', empty: 'None waiting.' },
  { status: 'approved', title: 'Checked', empty: 'None checked yet.' },
  { status: 'rejected', title: 'Sent back to the baker', empty: 'None sent back.' },
];

/**
 * The admin list. Live mode gets its rows from the server (`initialRows`); practice mode
 * (`initialRows` null) reads what a kitchen sent in this browser.
 */
export function FssaiAdminView({ initialRows }: { initialRows: FssaiAdminRow[] | null }) {
  const router = useRouter();
  const practice = initialRows === null;
  const [rows, setRows] = useState<FssaiAdminRow[]>(initialRows ?? []);

  const reload = useCallback(async () => {
    if (practice) setRows(await getFssaiAdminClient().listChecks());
    else router.refresh();
  }, [practice, router]);

  useEffect(() => {
    if (practice) void reload();
  }, [practice, reload]);
  useEffect(() => {
    if (initialRows) setRows(initialRows);
  }, [initialRows]);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">FSSAI number checks</h1>
        <p className="text-sm text-bk-ink/80">
          Numbers that match FSSAI&apos;s record are approved automatically. The ones under &quot;Needs your
          check&quot; didn&apos;t match, or the check service couldn&apos;t answer. For each, compare what the check found,
          or search the number on{' '}
          <a href={FOSCOS_LOOKUP_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            FSSAI&apos;s FoSCoS lookup
          </a>{' '}
          (FBO search). Approve only when the number, the name and the dates match FSSAI&apos;s record.
        </p>
        {practice && (
          <p className="rounded-xl bg-bk-mint/60 p-3 text-sm">
            Practice mode: this list shows what a kitchen sent in this browser. Nothing is stored online.
          </p>
        )}
      </header>
      {GROUPS.map((g) => {
        const list = rows.filter((r) => r.status === g.status);
        return (
          <section key={g.status} aria-labelledby={`fssai-${g.status}`} className="space-y-3">
            <h2 id={`fssai-${g.status}`} className="text-xl font-bold">
              {g.title} ({list.length})
            </h2>
            {list.length === 0 ? (
              <p className="text-sm text-bk-ink/70">{g.empty}</p>
            ) : (
              list.map((row) => <CheckRow key={row.shopId} row={row} onChanged={reload} />)
            )}
          </section>
        );
      })}
    </div>
  );
}

function CheckRow({ row, onChanged }: { row: FssaiAdminRow; onChanged: () => Promise<void> }) {
  const [name, setName] = useState(row.nameOnRecord ?? row.autoRecord?.name ?? '');
  const [validTill, setValidTill] = useState(row.validTill ?? '');
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<'idle' | 'reject'>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = toIstDateString(new Date());
  const client = getFssaiAdminClient();

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function openCertificate() {
    setError(null);
    try {
      const url = await client.certificateUrl(row.shopId);
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      else setError('Practice mode keeps the file on the baker’s device, so there is nothing to open here.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the certificate.');
    }
  }

  return (
    <article className="space-y-3 rounded-2xl border border-bk-ink/15 bg-white p-4" data-testid="fssai-admin-row">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <a href={`/s/${row.shopSlug}`} target="_blank" rel="noopener noreferrer" className="text-lg font-bold underline">
          {row.shopName}
        </a>
        <span className="text-sm text-bk-ink/70">Sent {formatDayMonthYear(row.submittedAt)}</span>
      </div>
      <p className="font-mono text-base tracking-wide">
        {row.fssaiNumber} <span className="font-sans text-sm text-bk-ink/70">({fssaiKind(row.fssaiNumber)})</span>
      </p>
      {row.status === 'approved' && (
        <p className="text-sm">
          {row.nameOnRecord} · {row.validTill ? `valid till ${formatMonthYear(row.validTill)}` : 'no end date'}
          {row.validTill && !isBadgeCurrent(row.validTill, today) && ' · ended, badge hidden'}
          {' · '}
          {row.source === 'auto' ? 'approved automatically' : 'approved by hand'}
        </p>
      )}
      {row.status !== 'approved' && <FssaiAutoResult row={row} />}
      {row.status === 'rejected' && <p className="text-sm">Sent back: {row.rejectReason}</p>}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={quiet} onClick={openCertificate} disabled={!row.hasCertificate}>
          <FileText className="h-4 w-4" aria-hidden="true" /> Open certificate
        </button>
        <a href={FOSCOS_LOOKUP_URL} target="_blank" rel="noopener noreferrer" className={quiet}>
          <ExternalLink className="h-4 w-4" aria-hidden="true" /> FoSCoS lookup
        </a>
      </div>

      {mode === 'idle' ? (
        <form
          className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => client.approve(row.shopId, { nameOnRecord: name.trim(), validTill }));
          }}
        >
          <label className="block space-y-1 text-sm font-semibold">
            <span>Name on the FSSAI record</span>
            <input className={field} value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            <span>Valid till (empty if none)</span>
            <input type="date" className={field} value={validTill} min={today} onChange={(e) => setValidTill(e.target.value)} />
          </label>
          <button type="submit" className={primary} disabled={busy || !name.trim()}>
            {row.status === 'approved' ? 'Update' : 'Approve'}
          </button>
          <button type="button" className="text-left text-sm font-bold underline sm:col-span-3" onClick={() => setMode('reject')}>
            Doesn&apos;t match? Send it back
          </button>
        </form>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => client.reject(row.shopId, reason.trim()));
          }}
        >
          <label className="block space-y-1 text-sm font-semibold">
            <span>What should the baker fix? (they see this)</span>
            <textarea className={field} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <div className="flex gap-2">
            <button type="submit" className={primary} disabled={busy || !reason.trim()}>
              Send back
            </button>
            <button type="button" className="min-h-11 px-3 text-sm font-bold" onClick={() => setMode('idle')}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm font-bold text-bk-umber">
          {error}
        </p>
      )}
    </article>
  );
}
