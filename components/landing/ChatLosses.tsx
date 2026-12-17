import { BRAND_NAME } from '@/lib/brand';
import { Eyebrow, sectionTitle } from '@/components/landing/Decor';

const LOST = [
  {
    line: 'Sorry, did you mean this Saturday or next?',
    tag: 'Wrong date',
    tone: 'bg-bk-rose-tint text-bk-rose-ink',
    shape: 'rounded-[26px_26px_26px_6px]',
  },
  {
    line: 'Oh no, you wanted "Happy Birthday Ammu" on it?',
    tag: 'Lost cake message',
    tone: 'bg-bk-butter text-bk-honey-ink',
    shape: 'rounded-[26px_26px_6px_26px] sm:ml-10',
  },
  {
    line: 'Reminder: could you send the advance today?',
    tag: 'Unpaid advance',
    tone: 'bg-bk-mint text-bk-mint-ink',
    shape: 'rounded-[26px_26px_26px_6px]',
  },
];

/** Why a link beats a long chat: three mix-ups every home baker knows, drawn as chat bubbles. */
export function ChatLosses() {
  return (
    <section className="relative z-[1] mx-auto flex max-w-[1200px] flex-wrap items-center gap-12 px-5 py-24 sm:px-6 lg:py-28">
      <div className="bk-rise flex min-w-0 flex-[1_1_420px] flex-col gap-4">
        <Eyebrow>sound familiar?</Eyebrow>
        <h2 className={sectionTitle}>Chats are lovely for chatting. Not for keeping orders.</h2>
        <p className="max-w-[500px] text-lg leading-[1.7] text-bk-cocoa">
          Dates get mixed up, the message for the cake is buried 40 messages up, and advances go unpaid. {BRAND_NAME}{' '}
          asks every customer the same questions, in the same order, so nothing slips.
        </p>
      </div>

      <ul className="bk-stagger flex min-w-0 flex-[1_1_420px] flex-col gap-5" aria-label="Messages that go wrong in chats">
        {LOST.map(({ line, tag, tone, shape }) => (
          <li
            key={line}
            className={`bk-rise flex flex-wrap items-center justify-between gap-3 border-[2.5px] border-bk-ink bg-white px-[22px] py-[18px] shadow-[0_5px_0_var(--color-bk-ink)] ${shape}`}
          >
            <span className="text-[17px]">&ldquo;{line}&rdquo;</span>
            <span className={`rounded-full px-3.5 py-1.5 text-sm font-extrabold ${tone}`}>{tag}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
