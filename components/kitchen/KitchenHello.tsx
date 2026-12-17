'use client';

import type { ReactNode } from 'react';
import { BellRing, CakeSlice, MessageSquareMore } from 'lucide-react';
import type { Enquiry, Order } from '@/lib/types';
import { Croissant, Donut, Macaron } from '@/components/landing/Bakes';
import { Cupcake } from '@/components/landing/Decor';
import { Floating } from '@/components/kitchen/KitchenDecor';

interface KitchenHelloProps {
  shopName: string;
  orders: Order[];
  enquiries: Enquiry[];
  /** Today's date in IST (YYYY-MM-DD). */
  today: string;
  /** Shown under the summary, e.g. the "turn on order alerts" button. */
  children?: ReactNode;
}

/** "Good morning" by the hour in Kochi, not the server's clock. */
export function greetingFor(date: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(date),
  );
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** The day's three numbers a baker checks first. */
export function daySummary(orders: Order[], enquiries: Enquiry[], today: string) {
  return {
    toConfirm: orders.filter((o) => o.status === 'new').length,
    dueToday: orders.filter((o) => o.fulfilDate === today && o.status !== 'cancelled' && o.status !== 'handed').length,
    toQuote: enquiries.filter((e) => e.status === 'new').length,
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The top of the Today tabs: a warm hello, the day in three frosting pills and a little shelf of
 * drawn bakes bobbing on a peach glow (the landing page's hero, made useful).
 */
export function KitchenHello({ shopName, orders, enquiries, today, children }: KitchenHelloProps) {
  const { toConfirm, dueToday, toQuote } = daySummary(orders, enquiries, today);
  const calm = toConfirm + dueToday + toQuote === 0;

  return (
    <section
      aria-label="Today at a glance"
      className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(120deg,#FFF6EA_0%,#FCE3D6_55%,#FDE7EC_100%)] px-5 py-6 sm:px-8 sm:py-7"
    >
      <div className="relative z-[1] max-w-[34rem] pr-20 sm:pr-0">
        <p className="font-hand text-2xl leading-none font-semibold text-[#8A2238]" suppressHydrationWarning>
          {greetingFor(new Date())}!
        </p>
        <h2 className="mt-1 font-display text-[1.75rem] leading-[1.1] text-ink sm:text-[2.1rem]">
          {calm ? 'A calm kitchen right now.' : 'Here’s your day at a glance.'}
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${shopName} today`}>
          <li className="k-lift inline-flex items-center gap-2 rounded-full bg-white/85 py-1.5 pr-3.5 pl-1.5 text-[0.95rem] font-bold text-ink shadow-[0_6px_14px_-10px_rgba(59,34,24,0.6)]">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#FDE2E7] text-[#8A2238]">
              <BellRing className="h-4 w-4" aria-hidden="true" />
            </span>
            {plural(toConfirm, 'new order to confirm', 'new orders to confirm')}
          </li>
          <li className="k-lift inline-flex items-center gap-2 rounded-full bg-white/85 py-1.5 pr-3.5 pl-1.5 text-[0.95rem] font-bold text-ink shadow-[0_6px_14px_-10px_rgba(59,34,24,0.6)]">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-butter text-[#7A5200]">
              <CakeSlice className="h-4 w-4" aria-hidden="true" />
            </span>
            {plural(dueToday, 'bake due today', 'bakes due today')}
          </li>
          <li className="k-lift inline-flex items-center gap-2 rounded-full bg-white/85 py-1.5 pr-3.5 pl-1.5 text-[0.95rem] font-bold text-ink shadow-[0_6px_14px_-10px_rgba(59,34,24,0.6)]">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#DFF0E7] text-[#1F5A3E]">
              <MessageSquareMore className="h-4 w-4" aria-hidden="true" />
            </span>
            {plural(toQuote, 'cake request to price', 'cake requests to price')}
          </li>
        </ul>
        {children && <div className="mt-4">{children}</div>}
      </div>

      {/* The bake shelf: a peach glow with four drawings bobbing at their own pace. */}
      <div aria-hidden="true" className="pointer-events-none absolute top-1 right-[-0.75rem] h-32 w-32 sm:top-1/2 sm:right-4 sm:h-64 sm:w-72 sm:-translate-y-1/2">
        <div className="absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.9)_0%,rgba(255,255,255,0)_70%)]" />
        <Floating className="absolute top-[14%] left-[18%] w-20 sm:top-[18%] sm:left-[30%] sm:w-28" tilt={-3} dur={4.6}>
          <Cupcake className="h-full w-full" />
        </Floating>
        <Floating className="absolute top-[4%] left-[2%] hidden w-16 sm:block" tilt={-12} dur={3.8} delay={-1.2}>
          <Donut className="h-full w-full" ground={false} />
        </Floating>
        <Floating className="absolute right-[2%] bottom-[8%] hidden w-[4.5rem] sm:block" tilt={8} dur={4.1} delay={-2.4}>
          <Croissant className="h-full w-full" ground={false} />
        </Floating>
        <Floating className="absolute bottom-[4%] left-[6%] hidden w-16 sm:block" tilt={10} dur={3.5} delay={-0.6}>
          <Macaron className="h-full w-full" ground={false} />
        </Floating>
      </div>
    </section>
  );
}
