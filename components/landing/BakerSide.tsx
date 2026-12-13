import { PhoneFrame } from '@/components/landing/PhoneFrame';
import kitchenBoard from '@/public/landing/kitchen-board.png';
import kitchenInsights from '@/public/landing/kitchen-insights.png';

const POINTS = [
  'Every order with its date, slot, flavour and message',
  'A bake list for each day, so you know what to make',
  'Customer birthdays and anniversaries coming up',
  'Bestsellers, busiest days and quiet seasons',
  'Money in and out, ready to download',
];

/** The baker's side: the kitchen board and insights, from the real app. */
export function BakerSide() {
  return (
    <section className="mx-auto grid max-w-[1160px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.08fr_1fr] lg:items-center lg:py-28">
      <div className="reveal">
        <p className="font-mono text-[11px] tracking-[0.14em] text-steel uppercase">
          05 · Kitchen Workbench
        </p>
        <h2 className="font-heading mt-3 text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] text-sign sm:text-[2.75rem]">
          Your side of the <em className="font-normal italic text-sienna">counter</em>
        </h2>
        <p className="mt-4 max-w-[33rem] text-[16px] leading-[1.62] text-steel sm:text-[17px]">
          A kitchen board on your phone that you can add to your home screen like an app. See what sells, when
          you&apos;re busiest and who keeps coming back.
        </p>
        <ul className="mt-8 divide-y divide-sign/12 border-y border-sign/12">
          {POINTS.map((point, idx) => (
            <li key={point} className="flex items-baseline gap-4 py-3 text-[15.5px] leading-[1.55] text-sign">
              <span aria-hidden="true" className="font-mono text-xs text-brass tabular-nums">
                0{idx + 1}
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="reveal grid grid-cols-2 gap-4 sm:gap-6">
        <PhoneFrame
          src={kitchenBoard}
          alt="The kitchen board: new orders with customer, time slot, items and status."
          className="mt-10"
        />
        <PhoneFrame
          src={kitchenInsights}
          alt="Insights: orders, busiest day and best sellers over the last 90 days."
        />
      </div>
    </section>
  );
}
