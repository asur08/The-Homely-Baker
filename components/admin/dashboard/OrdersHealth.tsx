import { formatInr } from '@/lib/format';
import type { AdminDashboard } from '@/lib/admin-dashboard/types';
import { card, percent, Section } from '@/components/admin/dashboard/parts';

const STATUS_NAMES = {
  new: 'Waiting for the baker',
  confirmed: 'Confirmed',
  preparing: 'Being made',
  ready: 'Ready',
  handed: 'Handed over',
  cancelled: 'Cancelled',
} as const;
const PAYMENT_NAMES = { unpaid: 'Not paid yet', deposit_paid: 'Advance paid', paid: 'Fully paid' } as const;
const ENQUIRY_NAMES = { new: 'New', quoted: 'Price sent', won: 'Won', lost: 'Lost' } as const;

function List<K extends string>({ names, counts, total }: { names: Record<K, string>; counts: Record<K, number>; total: number }) {
  return (
    <dl className="space-y-1 text-sm">
      {(Object.keys(names) as K[]).map((k) => (
        <div key={k} className="flex justify-between gap-3">
          <dt>{names[k]}</dt>
          <dd className="font-mono tabular-nums">
            {counts[k]} · {percent(counts[k], total)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Where orders and custom-cake enquiries stand. Money is what bakers marked, not platform income. */
export function OrdersHealth({
  orders,
  enquiries,
  fssai,
}: {
  orders: AdminDashboard['orders30d'];
  enquiries: AdminDashboard['enquiries'];
  fssai: AdminDashboard['fssai'];
}) {
  const total = Object.values(orders.byStatus).reduce((a, b) => a + b, 0);
  return (
    <Section
      id="orders"
      title="Orders and enquiries"
      note="Orders from the last 30 days. Customers pay bakers directly by UPI, so these amounts are the bakers' sales, not money the platform holds."
    >
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <div className={card} data-testid="admin-order-status">
          <h3 className="mb-2 font-bold">Order status</h3>
          <List names={STATUS_NAMES} counts={orders.byStatus} total={total} />
        </div>
        <div className={card} data-testid="admin-order-payment">
          <h3 className="mb-2 font-bold">Payment</h3>
          <List names={PAYMENT_NAMES} counts={orders.byPayment} total={total} />
          <p className="mt-3 text-sm">
            Marked received: <span className="font-mono font-bold">{formatInr(orders.receivedPaise)}</span>
          </p>
          <p className="text-sm">
            Average order: <span className="font-mono font-bold">{formatInr(orders.averagePaise)}</span>
          </p>
        </div>
        <div className={card} data-testid="admin-enquiries">
          <h3 className="mb-2 font-bold">Custom-cake enquiries (all time)</h3>
          <List names={ENQUIRY_NAMES} counts={enquiries.byStatus} total={enquiries.total} />
          <p className="mt-3 text-sm">
            Won: <span className="font-mono font-bold">{enquiries.winRatePercent === null ? '–' : `${enquiries.winRatePercent}%`}</span> of
            those decided
          </p>
        </div>
        <div className={card} data-testid="admin-fssai">
          <h3 className="mb-2 font-bold">FSSAI numbers</h3>
          <dl className="space-y-1 text-sm">
            {(
              [
                ['Checked', fssai.approved],
                ['Waiting for your check', fssai.pending],
                ['With the check service', fssai.checking],
                ['Sent back to the baker', fssai.rejected],
                ['Not sent yet', fssai.none],
              ] as const
            ).map(([label, n]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt>{label}</dt>
                <dd className="font-mono tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm">
            Automatic checks run: <span className="font-mono font-bold">{fssai.autoAttempts}</span>
          </p>
          <a href="/admin/fssai" className="mt-2 inline-block text-sm font-bold underline">
            Open FSSAI checks
          </a>
        </div>
      </div>
    </Section>
  );
}
