import type { AdminDashboard } from '@/lib/admin-dashboard/types';
import { card, Section } from '@/components/admin/dashboard/parts';

type Item = { count: number; text: string; href?: string };

/** What the admin may want to act on today. Empty when nothing needs them. */
export function NeedsYou({ attention }: { attention: AdminDashboard['attention'] }) {
  const items: Item[] = [
    { count: attention.fssaiWaiting, text: 'FSSAI numbers wait for your check', href: '/admin/fssai' },
    { count: attention.fssaiLookLater, text: 'FSSAI approvals to look at when you have time', href: '/admin/fssai' },
    { count: attention.paymentReportsOld, text: '"I\'ve paid" notes a baker hasn\'t answered for over a day' },
    { count: attention.ordersStuckNew, text: 'orders still not confirmed by the baker after a day' },
    { count: attention.bakersNoItems, text: 'shops with nothing on their menu yet' },
    { count: attention.bakersPaused, text: 'shops that paused taking orders' },
  ].filter((i) => i.count > 0);

  return (
    <Section id="needs-you" title="Needs you">
      {items.length === 0 ? (
        <p className={`${card} text-sm`}>Nothing needs you right now.</p>
      ) : (
        <ul className={`${card} space-y-2`} data-testid="admin-needs-you">
          {items.map((i) => (
            <li key={i.text} className="flex items-baseline gap-3">
              <span className="min-w-8 rounded-full bg-bk-blush px-2 text-center font-mono font-bold">{i.count}</span>
              {i.href ? (
                <a href={i.href} className="font-bold underline">
                  {i.text}
                </a>
              ) : (
                <span>{i.text}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
