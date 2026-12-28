import { formatInr } from '@/lib/format';
import { FREE_LAUNCH_NOTE } from '@/lib/platform-plans';
import type { AdminDashboard } from '@/lib/admin-dashboard/types';
import { Section, Tile } from '@/components/admin/dashboard/parts';

/** The six numbers an admin looks at first. */
export function Headline({ h }: { h: AdminDashboard['headline'] }) {
  return (
    <Section id="headline" title="At a glance">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Tile testId="tile-bakers" label="Bakers" value={h.bakers} sub={`${h.bakersNew7d} new this week · ${h.bakersNew30d} in 30 days`} />
        <Tile
          testId="tile-paid"
          label="Paid bakers"
          value={h.paidBakers}
          sub={`${h.freeBakers} on the free plan${FREE_LAUNCH_NOTE ? ` · ${FREE_LAUNCH_NOTE.toLowerCase()}` : ''}`}
        />
        <Tile testId="tile-orders" label="Orders, last 30 days" value={h.orders30d} sub={`${h.orders7d} this week · ${h.orders} all time`} />
        <Tile
          testId="tile-value"
          label="Order value, last 30 days"
          value={formatInr(h.value30dPaise)}
          sub={`${formatInr(h.valueAllPaise)} all time, cancelled orders left out`}
        />
        <Tile
          testId="tile-customers"
          label="Customers"
          value={h.customers}
          sub={`${h.repeatCustomers} ordered more than once (counted by phone number)`}
        />
        <Tile
          testId="tile-accounts"
          label="Accounts"
          value={h.accounts}
          sub={`${h.accountsActive7d} signed in this week · ${h.accountsWithoutShop} without a shop yet`}
        />
      </div>
    </Section>
  );
}
