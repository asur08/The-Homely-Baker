import { Wave, sectionTitle } from '@/components/landing/Decor';
import { SHOW_PLAN_PRICES } from '@/lib/platform-plans';
import { BoardPhone } from '@/components/landing/Phones';

const POINTS = [
  'Every order with its date, slot, flavour and message',
  'A bake list for each day, so you know what to make',
  'Customer birthdays and anniversaries coming up',
  'Bestsellers, busiest days and quiet seasons',
  'Money in and out, ready to download',
];

/** The baker's side: the kitchen board on their phone, with what it keeps track of. */
export function BakerSide() {
  return (
    <>
      <section className="relative z-[1] mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-5 py-24 sm:px-6 lg:py-28">
        <div className="bk-rise flex min-w-0 flex-[1_1_460px] flex-col gap-[18px]">
          <h2 className={sectionTitle}>A kitchen board that lives on your phone</h2>
          <p className="text-lg leading-[1.7] text-bk-cocoa">
            Add it to your home screen like an app. See what sells, when you&apos;re busiest and who keeps coming back.
          </p>
          <ul className="mt-1 flex flex-wrap gap-3">
            {POINTS.map((point) => (
              <li
                key={point}
                className="bk-pill rounded-full bg-white px-4 py-2.5 text-[15px] font-bold shadow-[0_10px_24px_-14px_rgba(59,34,24,0.4)] hover:bg-bk-blush"
              >
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="bk-rise flex min-w-0 flex-[1_1_340px] justify-center">
          <BoardPhone />
        </div>
      </section>
      {/* The wave leads into the mint pricing band, so it goes when prices are hidden. */}
      {SHOW_PLAN_PRICES && <Wave from="cream" to="mint" />}
    </>
  );
}
