import { Check } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';
import { formatInr } from '@/lib/format';
import { ORDER_STEPS } from '@/components/kitchen/OrderSteps';
import type { Lit } from '@/components/landing/cake-story/steps';

/**
 * The order the hero cake is being made for, as a ticket beside it. Its five beads are the kitchen
 * board's own steps (New, Confirmed, Baking, Ready, Handed over) and light up as the cake gets made.
 * Lives inside the cake story's picture, so screen readers hear the picture's label instead.
 */
export function OrderTicket({ lit }: { lit: Lit }) {
  const paid = lit >= 2;
  const done = lit === 5;
  return (
    <div
      data-testid="cake-ticket"
      data-lit={lit}
      className="bk-ticket relative w-[272px] max-w-full rotate-[-2deg] rounded-[24px] border-[2.5px] border-bk-ink bg-white px-4 pt-3.5 pb-4 text-bk-ink shadow-[0_6px_0_var(--color-bk-ink)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-hand text-[22px] leading-none text-bk-terra">new order</span>
        <span className="rounded-full bg-bk-mint px-2.5 py-1 text-[11px] font-extrabold text-bk-mint-ink">
          via {BRAND_NAME}
        </span>
      </div>
      <p className="bk-soft mt-1.5 font-bake text-[18px] leading-tight font-bold">Chocolate truffle cake</p>
      <p className="mt-0.5 text-[12.5px] text-bk-cocoa">1 kg · This Saturday · 4 to 6 PM</p>
      <p className="text-[12.5px] text-bk-cocoa">On the cake: &ldquo;Happy Birthday Ammu&rdquo;</p>
      <p
        className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-extrabold whitespace-nowrap transition-colors duration-300 ${
          paid ? 'bg-bk-mint text-bk-mint-ink' : 'bg-bk-butter text-bk-honey-ink'
        }`}
      >
        {paid && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
        Advance {formatInr(65000)} {paid ? 'paid by UPI' : 'due once you confirm'}
      </p>

      <ol className="relative mt-3.5 grid grid-cols-5">
        {/* The piping line under the beads, filling up to the newest lit one. */}
        <span
          aria-hidden="true"
          className="absolute top-[9px] right-[10%] left-[10%] h-1.5 rounded-full bg-bk-ink/10"
        />
        <span
          aria-hidden="true"
          className="bk-ticket-fill absolute top-[9px] left-[10%] h-1.5 w-[80%] origin-left rounded-full bg-bk-crust"
          style={{ transform: `scaleX(${(lit - 1) / 4})` }}
        />
        {ORDER_STEPS.map((step, i) => {
          const on = i < lit;
          const now = i === lit - 1;
          return (
            <li key={step.status} className="relative flex flex-col items-center gap-1 text-center">
              <span
                data-bead
                data-on={on ? (now ? 'now' : 'done') : undefined}
                className={`bk-bead h-6 w-6 rounded-full border-[2.5px] ${
                  now
                    ? 'scale-110 border-bk-ink bg-bk-terra'
                    : on
                      ? 'border-bk-ink bg-bk-honey'
                      : 'border-bk-ink/25 bg-bk-cream'
                }`}
              />
              <span
                className={`text-[10.5px] leading-[1.15] ${now ? 'font-extrabold text-bk-ink' : on ? 'font-bold text-bk-cocoa' : 'text-bk-umber'}`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {done && (
        <span className="bk-stamp absolute -right-3 -bottom-4 rotate-[-8deg] rounded-full border-[2.5px] border-bk-ink bg-bk-honey px-3 py-1 font-hand text-[20px] leading-none">
          handed over!
        </span>
      )}
    </div>
  );
}
