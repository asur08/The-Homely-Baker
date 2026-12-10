interface StatTileProps {
  label: string;
  value: string;
  hint?: string;
  /** 'primary' fills the tile with the shop colour. */
  tone?: 'plain' | 'primary' | 'butter';
  testId?: string;
}

const TONES = {
  plain: 'bg-cream',
  primary: 'bg-primary',
  butter: 'bg-butter/60',
} as const;

/** One number with a label, used on the Money and Insights tabs. */
export function StatTile({ label, value, hint, tone = 'plain', testId }: StatTileProps) {
  return (
    <div className={`rounded-[var(--radius-tile)] border border-ink/15 p-3 ${TONES[tone]}`}>
      <p className="text-[11px] font-semibold text-ink/75">{label}</p>
      <p data-testid={testId} className="mt-1 font-display text-xl font-bold text-ink sm:text-2xl">
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[11px] text-ink/75">{hint}</p>}
    </div>
  );
}
