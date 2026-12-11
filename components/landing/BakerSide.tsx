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
    <section className="mx-auto grid max-w-[1120px] gap-12 px-5 py-18 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:py-28">
      <div className="reveal">
        <h2 className="font-heading text-[2.125rem] leading-[1.05] font-extrabold tracking-[-0.02em] sm:text-[2.875rem]">
          Your side of the counter
        </h2>
        <p className="mt-4 max-w-[32rem] text-[17px] leading-[1.55] text-steel sm:text-lg">
          A kitchen board on your phone that you can add to your home screen like an app. See what sells, when
          you&apos;re busiest and who keeps coming back.
        </p>
        <ul className="mt-8 space-y-3">
          {POINTS.map((point) => (
            <li key={point} className="flex gap-3 text-[16px] leading-[1.5]">
              <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-halwa" />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className="reveal grid grid-cols-2 gap-4 sm:gap-6">
        <PhoneFrame src={kitchenBoard} alt="The kitchen board: new orders with customer, time slot, items and status." className="mt-10" />
        <PhoneFrame src={kitchenInsights} alt="Insights: orders, busiest day and best sellers over the last 90 days." />
      </div>
    </section>
  );
}
