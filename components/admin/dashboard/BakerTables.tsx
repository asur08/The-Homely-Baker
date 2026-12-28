import { formatInr } from '@/lib/format';
import { formatDayMonthYear } from '@/lib/fssai';
import type { AdminBakerRow } from '@/lib/admin-dashboard/types';
import { DirectoryToggle } from '@/components/admin/dashboard/DirectoryToggle';
import { card, Section } from '@/components/admin/dashboard/parts';

const PLAN = { free: 'Free', baker: 'Home Baker', pro: 'Pro' } as const;
const FSSAI = { none: 'Not sent', pending: 'Needs check', checking: 'Checking', approved: 'Checked', rejected: 'Sent back' } as const;
const th = 'pb-2 pr-3 text-left font-bold whitespace-nowrap';
const td = 'py-2 pr-3 align-top';
const num = `${td} font-mono tabular-nums`;
const day = (iso: string | null) => (iso ? formatDayMonthYear(iso) : '–');

function ShopLink({ b }: { b: AdminBakerRow }) {
  return (
    <a href={`/s/${b.slug}`} target="_blank" rel="noopener noreferrer" className="font-bold underline">
      {b.name}
    </a>
  );
}

/** The ten bakers with the most orders in the last 30 days. */
export function TopBakers({ rows }: { rows: AdminBakerRow[] }) {
  return (
    <Section id="top" title="Top bakers" note="By orders in the last 30 days, then by all-time order value.">
      {rows.length === 0 ? (
        <p className={`${card} text-sm`}>No orders yet, so there is no ranking.</p>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[36rem] text-sm" data-testid="admin-top-bakers">
            <thead>
              <tr className="text-bk-ink/75">
                <th className={th}>#</th>
                <th className={th}>Baker</th>
                <th className={th}>Orders (30 days)</th>
                <th className={th}>Value (30 days)</th>
                <th className={th}>Orders (all time)</th>
                <th className={th}>Value (all time)</th>
                <th className={th}>Last order</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b, i) => (
                <tr key={b.slug} className="border-t border-bk-ink/10">
                  <td className={num}>{i + 1}</td>
                  <td className={td}>
                    <ShopLink b={b} />
                  </td>
                  <td className={num}>{b.orders30d}</td>
                  <td className={num}>{formatInr(b.value30dPaise)}</td>
                  <td className={num}>{b.ordersAll}</td>
                  <td className={num}>{formatInr(b.valueAllPaise)}</td>
                  <td className={td}>{day(b.lastOrderAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}

function shopState(b: AdminBakerRow): string {
  if (!b.active) return 'Switched off';
  if (!b.takingOrders) return 'Paused';
  if (b.hiddenByAdmin) return 'Open, hidden by you';
  return b.listed ? 'Open, in Find a baker' : 'Open, baker chose not to list';
}

/**
 * Every baker, newest first, with the owner's email so the admin can get in touch, and a button
 * to hide a shop (a test shop, say) from Find a baker.
 */
export function AllBakers({ rows, practice = false }: { rows: AdminBakerRow[]; practice?: boolean }) {
  return (
    <Section
      id="bakers"
      title={`All bakers (${rows.length})`}
      note="Newest first. Hide takes a shop out of Find a baker only: its own link and orders keep working."
    >
      {rows.length === 0 ? (
        <p className={`${card} text-sm`}>No bakers yet.</p>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[64rem] text-sm" data-testid="admin-all-bakers">
            <thead>
              <tr className="text-bk-ink/75">
                <th className={th}>Baker</th>
                <th className={th}>Owner email</th>
                <th className={th}>Joined</th>
                <th className={th}>Plan</th>
                <th className={th}>Shop</th>
                <th className={th}>FSSAI</th>
                <th className={th}>Menu items</th>
                <th className={th}>Orders</th>
                <th className={th}>Last order</th>
                <th className={th}>Find a baker</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.slug} className="border-t border-bk-ink/10">
                  <td className={td}>
                    <ShopLink b={b} />
                  </td>
                  <td className={`${td} break-all`}>
                    {b.ownerEmail ? (
                      <a href={`mailto:${b.ownerEmail}`} className="underline">
                        {b.ownerEmail}
                      </a>
                    ) : (
                      '–'
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{day(b.createdAt)}</td>
                  <td className={td}>{PLAN[b.plan]}</td>
                  <td className={td}>{shopState(b)}</td>
                  <td className={td}>
                    {FSSAI[b.fssai]}
                    {b.fssaiLookLater ? ' (look later)' : ''}
                  </td>
                  <td className={num}>{b.activeItems}</td>
                  <td className={num}>{b.ordersAll}</td>
                  <td className={`${td} whitespace-nowrap`}>{day(b.lastOrderAt)}</td>
                  <td className={td}>
                    <DirectoryToggle shopId={b.id} shopName={b.name} hidden={b.hiddenByAdmin} practice={practice} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
