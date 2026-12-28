import type { AdminDashboard } from '@/lib/admin-dashboard/types';
import { Bar, card, percent, Section } from '@/components/admin/dashboard/parts';

const PLAN_NAMES = { free: 'Free', baker: 'Home Baker', pro: 'Pro Baker' } as const;

/** Plan split, and how far bakers get from signing in to their first order. */
export function PlansAndFunnel({ plans, funnel }: Pick<AdminDashboard, 'plans' | 'funnel'>) {
  const total = plans.free + plans.baker + plans.pro;
  const top = funnel[0]?.count ?? 0;
  const max = Math.max(0, ...funnel.map((s) => s.count));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section id="plans" title="Plans" note="Plan payments aren't built yet, so every baker is on Free for now.">
        <ul className={`${card} space-y-3`} data-testid="admin-plans">
          {(Object.keys(PLAN_NAMES) as (keyof typeof PLAN_NAMES)[]).map((p) => (
            <li key={p} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-bold">{PLAN_NAMES[p]}</span>
                <span className="font-mono tabular-nums">
                  {plans[p]} · {percent(plans[p], total)}
                </span>
              </div>
              <Bar value={plans[p]} max={total} label={`${PLAN_NAMES[p]}: ${plans[p]}`} />
            </li>
          ))}
        </ul>
      </Section>
      <Section id="funnel" title="From sign-in to first order" note="How many have reached each step.">
        <ol className={`${card} space-y-3`} data-testid="admin-funnel">
          {funnel.map((s) => (
            <li key={s.label} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-bold">{s.label}</span>
                <span className="font-mono tabular-nums">
                  {s.count}
                  {s !== funnel[0] && top > 0 ? ` · ${percent(s.count, top)}` : ''}
                </span>
              </div>
              <Bar value={s.count} max={max} label={`${s.label}: ${s.count}`} />
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
