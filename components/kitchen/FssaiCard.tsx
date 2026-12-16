'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { fssaiKind, fssaiNumberError, formatDayMonthYear, formatMonthYear, isBadgeCurrent, type FssaiCheck } from '@/lib/fssai';
import { certificateFileError, getFssaiBakerClient } from '@/lib/fssai-client';
import { toIstDateString } from '@/lib/lead-time';
import { isPracticeMode } from '@/lib/repo';
import { BRAND_NAME } from '@/lib/brand';
import type { ShopConfig } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';

const field = 'w-full rounded-xl border border-ink/20 bg-white px-3 py-2.5 text-base disabled:opacity-60';
const button =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-cream hover:opacity-90 disabled:opacity-50';

/** What the baker sees about their check, in one line. */
export function statusLine(check: FssaiCheck, today: string): string {
  if (check.status === 'pending') return 'Sent for checking. The badge shows on your page once we have matched it on FSSAI’s public record.';
  if (check.status === 'rejected') return `We couldn’t match it: ${check.rejectReason ?? 'please send it again.'}`;
  if (!isBadgeCurrent(check.validTill, today)) {
    return `Your checked number ran out on ${formatDayMonthYear(check.validTill ?? '')}. Send the renewed certificate to show the badge again.`;
  }
  return `Checked. Your page shows "FSSAI number checked · Valid till ${formatMonthYear(check.validTill ?? '')}".`;
}

/**
 * Kitchen card (Shop, then Settings): the baker sends their FSSAI number and certificate. The
 * file stays private; the shop page shows only the number, the name on record and the dates.
 */
export function FssaiCard({ shop }: { shop: ShopConfig }) {
  const [check, setCheck] = useState<FssaiCheck | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [number, setNumber] = useState(() => shop.fssai.replace(/\D/g, '').slice(0, 14));
  const [file, setFile] = useState<File | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const today = toIstDateString(new Date());

  useEffect(() => {
    let alive = true;
    getFssaiBakerClient(() => shop.name)
      .getCheck(shop.slug)
      .then((c) => {
        if (!alive) return;
        setCheck(c);
        if (c) setNumber(c.fssaiNumber);
      })
      .catch(() => alive && setError('Could not load your FSSAI details. Please refresh.'))
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [shop.slug, shop.name]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const problem = fssaiNumberError(number) ?? (file ? certificateFileError(file) : 'Please add your FSSAI certificate.');
    if (problem) return setError(problem);
    setError(null);
    setSending(true);
    try {
      const saved = await getFssaiBakerClient(() => shop.name).submit(shop.slug, number, file as File);
      setCheck(saved);
      setEditing(false);
      setFile(null);
      pushToast('FSSAI details sent for checking', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send. Please try again.');
    } finally {
      setSending(false);
    }
  }

  const showForm = loaded && (!check || editing || check.status === 'rejected');

  return (
    <section aria-labelledby="fssai-card-title" className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-white/60 p-4">
      <div className="flex items-start gap-2">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
        <div>
          <h2 id="fssai-card-title" className="font-heading text-lg font-semibold">
            FSSAI number check
          </h2>
          <p className="text-sm text-ink/80">
            We match your number against FSSAI&apos;s public record. Once it&apos;s checked, your shop page shows
            &quot;FSSAI number checked&quot; with its valid-till date.
          </p>
        </div>
      </div>

      {!loaded && <p className="text-sm text-ink/70">Loading…</p>}

      {check && (
        <div className="rounded-xl bg-butter/40 p-3 text-sm" data-testid="fssai-status">
          <p className="font-semibold">
            {fssaiKind(check.fssaiNumber)} {check.fssaiNumber}
          </p>
          <p>{statusLine(check, today)}</p>
          {check.status !== 'rejected' && !editing && (
            <button type="button" className="mt-2 text-sm font-semibold underline" onClick={() => setEditing(true)}>
              Send a new number or certificate
            </button>
          )}
        </div>
      )}

      {showForm && (
        <form onSubmit={send} className="space-y-3" noValidate>
          <label className="block space-y-1 text-sm font-medium">
            <span>FSSAI number (14 digits)</span>
            <input
              className={field}
              inputMode="numeric"
              autoComplete="off"
              value={number}
              onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 14))}
            />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>Certificate (PDF or photo, up to 5 MB)</span>
            <input
              type="file"
              className={field}
              accept="application/pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <p className="text-sm text-ink/70">
            Your certificate stays private: only you and the {BRAND_NAME} team can open it, because it shows your
            address and photo. Customers see only the number, the name on record and the dates.
            {isPracticeMode() && ' Practice mode: this is saved in this browser only.'}
          </p>
          {error && (
            <p role="alert" className="text-sm font-medium text-accent">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={button} disabled={sending}>
              {sending ? 'Sending…' : 'Send for checking'}
            </button>
            {editing && (
              <button type="button" className="min-h-11 px-3 text-sm font-semibold" onClick={() => setEditing(false)}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
      {!showForm && error && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error}
        </p>
      )}
    </section>
  );
}
