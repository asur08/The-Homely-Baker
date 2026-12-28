// Small building blocks shared by the dashboard sections.
import type { ReactNode } from 'react';

export const card = 'rounded-2xl border border-bk-ink/15 bg-white p-4';

export function Section({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={`admin-${id}`} className="space-y-3">
      <div className="space-y-1">
        <h2 id={`admin-${id}`} className="text-xl font-bold">
          {title}
        </h2>
        {note && <p className="text-sm text-bk-ink/75">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export function Tile({ label, value, sub, testId }: { label: string; value: ReactNode; sub?: ReactNode; testId?: string }) {
  return (
    <div className={card} data-testid={testId}>
      <p className="text-sm font-bold text-bk-ink/75">{label}</p>
      <p className="mt-1 font-mono text-3xl font-bold tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-sm text-bk-ink/75">{sub}</p>}
    </div>
  );
}

/** A thin bar for a count against the largest count in its group. */
export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const width = max > 0 ? Math.max(value > 0 ? 4 : 0, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2.5 w-full rounded-full bg-bk-ink/10" role="img" aria-label={label}>
      <div className="h-2.5 rounded-full bg-bk-terra" style={{ width: `${width}%` }} />
    </div>
  );
}

export const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–');
