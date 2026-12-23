'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { REPORT_LIMITS } from '@/lib/bug-report/schema';
import { scrubPagePath } from '@/lib/bug-report/scrub';
import { takeHumanCheckHeaders } from '@/lib/human-check-token';
import { HumanCheck } from '@/components/ui/HumanCheck';

interface ReportFormProps {
  /** The page the person came from, when the link said so (?from=). */
  from?: string;
  /** Shop slug when the report starts on a shop page. */
  shop?: string;
}

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'sent'; reference: number }
  | { kind: 'error'; message: string };

const INPUT =
  'w-full rounded-[var(--radius-tile,0.75rem)] border border-ink/25 bg-cream px-3.5 py-2.5 text-base text-ink placeholder:text-ink/55 focus:border-ink focus:outline-none';
const LABEL = 'block text-sm font-semibold text-ink';

/** The page this person came from on our own site, or '' (other sites are never recorded). */
function referrerPath(): string {
  try {
    const ref = new URL(document.referrer);
    return ref.origin === window.location.origin ? ref.pathname : '';
  } catch {
    return '';
  }
}

/** "Report a problem": a short form that becomes a ticket for the AI investigator. */
export function ReportForm({ from = '', shop }: ReportFormProps) {
  const [doing, setDoing] = useState('');
  const [wrong, setWrong] = useState('');
  const [expected, setExpected] = useState('');
  const [website, setWebsite] = useState('');
  const [page, setPage] = useState(from);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  useEffect(() => {
    if (!from) setPage(referrerPath());
  }, [from]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...takeHumanCheckHeaders() },
        body: JSON.stringify({
          doing,
          wrong,
          expected,
          page,
          shop,
          website,
          context: {
            userAgent: navigator.userAgent,
            viewport: `${window.innerWidth}x${window.innerHeight}`,
            language: navigator.language,
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { reference?: number; message?: string };
      if (res.ok) setStatus({ kind: 'sent', reference: data.reference ?? 0 });
      else setStatus({ kind: 'error', message: data.message ?? 'We could not send your report. Please try again.' });
    } catch {
      setStatus({ kind: 'error', message: 'No connection. Please check your internet and try again.' });
    }
  }

  if (status.kind === 'sent') {
    return (
      <div role="status" className="space-y-2 rounded-2xl border border-ink/15 bg-cream p-5 text-ink">
        <p className="font-heading text-xl font-bold">Thank you, we got it.</p>
        <p>
          We&apos;ll look into it and fix it as soon as we can.
          {status.reference > 0 && <> Your report number is #{status.reference}.</>}
        </p>
      </div>
    );
  }

  const sending = status.kind === 'sending';
  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-ink/15 bg-cream p-5 text-ink sm:p-6">
      <p className="text-sm text-ink/80">
        Please don&apos;t type your name, phone number or payment details. We don&apos;t need them to fix the problem.
      </p>
      <div className="space-y-1">
        <label htmlFor="report-doing" className={LABEL}>What were you trying to do?</label>
        <textarea id="report-doing" required rows={2} maxLength={REPORT_LIMITS.doing} value={doing}
          onChange={(e) => setDoing(e.target.value)} placeholder="For example: add a chocolate cake to my basket" className={INPUT} />
      </div>
      <div className="space-y-1">
        <label htmlFor="report-wrong" className={LABEL}>What went wrong?</label>
        <textarea id="report-wrong" required rows={4} maxLength={REPORT_LIMITS.wrong} value={wrong}
          onChange={(e) => setWrong(e.target.value)} placeholder="For example: I tapped Add and nothing happened" className={INPUT} />
      </div>
      <div className="space-y-1">
        <label htmlFor="report-expected" className={LABEL}>What did you expect to happen? (optional)</label>
        <textarea id="report-expected" rows={2} maxLength={REPORT_LIMITS.expected} value={expected}
          onChange={(e) => setExpected(e.target.value)} className={INPUT} />
      </div>
      {/* Hidden from people; bots fill it in. */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor="report-website">Website</label>
        <input id="report-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <p className="text-sm text-ink/80">
        {page ? <>We&apos;ll also send the page you were on ({scrubPagePath(page)}), </> : <>We&apos;ll also send </>}
        your phone or computer type and the time, to help us find the problem.
      </p>
      {status.kind === 'error' && (
        <p role="alert" className="rounded-xl bg-accent/15 p-3 text-sm font-semibold text-ink">{status.message}</p>
      )}
      <HumanCheck />
      <button type="submit" disabled={sending}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-6 text-base font-semibold text-cream disabled:opacity-60">
        {sending ? 'Sending…' : 'Send report'}
      </button>
    </form>
  );
}
