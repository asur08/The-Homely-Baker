import { formatInr } from '@/lib/format';

/** The sample order on every slip: one celebration cake, as a customer would order it. */
export const SAMPLE_ORDER = {
  number: '0427',
  name: 'Meera J.',
  cake: 'Chocolate truffle cake, 1 kg · eggless',
  message: '“Happy Birthday Ammu”',
  pickup: 'Sat, 4 – 6 pm · pickup',
  totalPaise: 165000,
  advancePaise: 82500,
} as const;

const ROWS: { label: string; value: string }[] = [
  { label: 'Name', value: SAMPLE_ORDER.name },
  { label: 'Cake', value: SAMPLE_ORDER.cake },
  { label: 'On the cake', value: SAMPLE_ORDER.message },
  { label: 'When', value: SAMPLE_ORDER.pickup },
];

/**
 * A carbon-copy order slip: a printed header with the shop's name and a red number, ruled rows
 * filled in by hand in ballpoint blue. With `write`, the handwriting writes itself in on load.
 */
export function OrderSlip({ shop, write = false, ticks = false }: { shop: string; write?: boolean; ticks?: boolean }) {
  return (
    <div className="ob-slip ob-slip-punched px-5 pt-5 pb-6 sm:px-7">
      <div className="flex items-start justify-between gap-4 border-b-2 border-[var(--ob-ink)] pb-3">
        <div className="min-w-0">
          <p className="ob-print truncate font-[family-name:var(--ob-display)] text-[1.35rem] leading-tight font-extrabold tracking-[-0.01em] uppercase">
            {shop}
          </p>
          <p className="text-[0.72rem] font-bold tracking-[0.14em] text-[var(--ob-muted)] uppercase">Cake order</p>
        </div>
        <p className="shrink-0 text-right">
          <span className="block text-[0.68rem] font-bold tracking-[0.12em] text-[var(--ob-muted)] uppercase">No.</span>
          <span className="ob-num text-[1.5rem] leading-none">{SAMPLE_ORDER.number}</span>
        </p>
      </div>
      <dl className="mt-2">
        {ROWS.map((row, i) => (
          <div key={row.label} className="ob-rule-row">
            <dt className="ob-rule-label">{row.label}</dt>
            <dd className="flex items-baseline justify-between gap-2">
              <span className={`ob-hand text-[1.45rem] ${write ? 'ob-write' : ''}`} style={{ ['--i' as string]: i }}>
                {row.value}
              </span>
              {ticks && <Tick i={i} />}
            </dd>
          </div>
        ))}
        <div className="ob-rule-row">
          <dt className="ob-rule-label">Money</dt>
          <dd className="flex items-baseline justify-between gap-2">
            <span className={`ob-hand text-[1.45rem] ${write ? 'ob-write' : ''}`} style={{ ['--i' as string]: 4 }}>
              {formatInr(SAMPLE_ORDER.totalPaise)} · advance {formatInr(SAMPLE_ORDER.advancePaise)}
            </span>
            {ticks && <Tick i={4} />}
          </dd>
        </div>
      </dl>
      <p className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[0.8rem] text-[var(--ob-muted)]">
        <span>Confirm it, and the customer gets a UPI link for the advance.</span>
        <span className="ob-stamp inline-flex items-center rounded-[4px] border-2 border-[var(--ob-red)] px-2 py-0.5 text-[0.72rem] font-extrabold tracking-[0.16em] text-[var(--ob-red)] uppercase">
          New order
        </span>
      </p>
    </div>
  );
}

function Tick({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 20 20" className="ob-tick h-5 w-5 shrink-0 text-[var(--ob-green)]" style={{ ['--i' as string]: i }} aria-hidden="true">
      <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The slip with its pink and yellow carbon copies stacked behind it. */
export function SlipStack({ shop, write = false }: { shop: string; write?: boolean }) {
  return (
    <div className="relative mr-4 mb-4 sm:mr-5 sm:mb-5">
      <div aria-hidden="true" className="ob-sheet-under translate-x-4 translate-y-4 bg-[var(--ob-yellow)] sm:translate-x-5 sm:translate-y-5" />
      <div aria-hidden="true" className="ob-sheet-under translate-x-2 translate-y-2 bg-[var(--ob-pink)] sm:translate-x-2.5 sm:translate-y-2.5" />
      <div className="relative">
        <OrderSlip shop={shop} write={write} />
      </div>
    </div>
  );
}
