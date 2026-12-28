import { formatInr } from '@/lib/format';
import type { AdminDashboard } from '@/lib/admin-dashboard/types';
import { Bar, card, Section } from '@/components/admin/dashboard/parts';

const weekLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The last 8 weeks (Monday to Sunday, IST), newest at the bottom. */
export function Weekly({ weeks }: { weeks: AdminDashboard['weeks'] }) {
  const maxOrders = Math.max(0, ...weeks.map((w) => w.orders));
  const maxBakers = Math.max(0, ...weeks.map((w) => w.newBakers));
  return (
    <Section id="weekly" title="Week by week" note="The last 8 weeks, Monday to Sunday. The last row is this week so far.">
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[32rem] text-sm" data-testid="admin-weekly">
          <thead>
            <tr className="text-left text-bk-ink/75">
              <th className="pb-2 font-bold">Week of</th>
              <th className="pb-2 font-bold">New bakers</th>
              <th className="pb-2 font-bold">Orders</th>
              <th className="pb-2 text-right font-bold">Order value</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.weekStart} className="border-t border-bk-ink/10">
                <td className="py-2 pr-3 whitespace-nowrap">{weekLabel.format(new Date(`${w.weekStart}T00:00:00Z`))}</td>
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 font-mono tabular-nums">{w.newBakers}</span>
                    <Bar value={w.newBakers} max={maxBakers} label={`${w.newBakers} new bakers`} />
                  </div>
                </td>
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="w-8 font-mono tabular-nums">{w.orders}</span>
                    <Bar value={w.orders} max={maxOrders} label={`${w.orders} orders`} />
                  </div>
                </td>
                <td className="py-2 text-right font-mono tabular-nums">{formatInr(w.valuePaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
