import type { AdminDashboard } from '@/lib/admin-dashboard/types';
import { AdminNav } from '@/components/admin/AdminNav';
import { AllBakers, TopBakers } from '@/components/admin/dashboard/BakerTables';
import { Headline } from '@/components/admin/dashboard/Headline';
import { NeedsYou } from '@/components/admin/dashboard/NeedsYou';
import { OrdersHealth } from '@/components/admin/dashboard/OrdersHealth';
import { PlansAndFunnel } from '@/components/admin/dashboard/PlansAndFunnel';
import { Weekly } from '@/components/admin/dashboard/Weekly';

const asOf = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
});

/** The platform admin's dashboard. Server rendered: no data reaches the browser beyond what is shown. */
export function AdminDashboardView({ data, practice }: { data: AdminDashboard; practice: boolean }) {
  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <AdminNav current="dashboard" />
        <h1 className="text-3xl font-bold">Admin dashboard</h1>
        <p className="text-sm text-bk-ink/75">
          Numbers as of {asOf.format(new Date(data.generatedAt))} IST. Refresh the page for newer ones.
        </p>
        {practice && (
          <p className="rounded-xl bg-bk-mint/60 p-3 text-sm">
            Practice mode: the dashboard reads the live database, so it is empty here.
          </p>
        )}
        {data.ordersCapped && (
          <p className="rounded-xl bg-bk-butter p-3 text-sm">
            There are more orders than this page reads at once, so order numbers cover the newest ones only.
          </p>
        )}
      </header>
      <NeedsYou attention={data.attention} />
      <Headline h={data.headline} />
      <PlansAndFunnel plans={data.plans} funnel={data.funnel} />
      <Weekly weeks={data.weeks} />
      <TopBakers rows={data.topBakers} />
      <OrdersHealth orders={data.orders30d} enquiries={data.enquiries} fssai={data.fssai} />
      <AllBakers rows={data.bakers} practice={practice} />
    </div>
  );
}
