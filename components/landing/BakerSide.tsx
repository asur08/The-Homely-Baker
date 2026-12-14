import { Eyebrow, Wave, sectionTitle } from '@/components/landing/Decor';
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
      <section className="relative z-[1] mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-5 py-20 sm:px-6">
        <div className="bk-rise flex min-w-0 flex-[1_1_460px] flex-col gap-[18px]">
          <Eyebrow>your side of the counter</Eyebrow>
          <h2 className={sectionTitle}>A kitchen board that lives on your phone</h2>
          <p className="text-lg leading-[1.6] text-bk-cocoa">
            Add it to your home screen like an app. See what sells, when you&apos;re busiest and who keeps coming back.
          </p>
          <ul className="flex flex-wrap gap-2.5">
            {POINTS.map((point) => (
              <li
                key={point}
                className="bk-pill rounded-full border-2 border-bk-ink bg-white px-4 py-2.5 text-[15px] font-bold hover:bg-bk-blush"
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
      <Wave from="cream" to="mint" />
    </>
  );
}
