import { BRAND_NAME } from '@/lib/brand';

const LOST = [
  { line: 'Sorry, did you mean this Saturday or next?', tag: 'Wrong date', ref: 'MSG 14' },
  { line: 'Oh no, you wanted "Happy Birthday Ammu" on it?', tag: 'Lost plaque note', ref: 'MSG 41' },
  { line: 'Reminder: could you send the advance today?', tag: 'Unpaid advance', ref: 'MSG 68' },
];

/** Why a structured link beats a long chat: three real mistakes every home baker knows. */
export function ChatLosses() {
  return (
    <section className="border-b border-sign/12 bg-cinnamon">
      <div className="mx-auto grid max-w-[1160px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center lg:py-28">
        <div className="reveal">
          <p className="font-mono text-[11px] tracking-[0.14em] text-steel uppercase">
            01 · The Chat Bottleneck
          </p>
          <h2 className="font-heading mt-3 text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] text-sign sm:text-[2.75rem]">
            Chats are great for talking. <em className="font-normal italic text-sienna">Not</em> for keeping orders
          </h2>
          <p className="mt-5 max-w-[33rem] text-[16px] leading-[1.62] text-steel sm:text-[17px]">
            Dates get mixed up, the message for the cake is buried 40 messages up, and advances go unpaid. {BRAND_NAME}{' '}
            asks every customer the same questions, in the same order, so nothing slips.
          </p>
        </div>

        <ul className="reveal space-y-3" aria-label="Messages that go wrong in chats">
          {LOST.map(({ line, tag, ref }) => (
            <li
              key={line}
              className="flex flex-col gap-2 rounded border border-sign/15 bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <div className="space-y-1">
                <span className="block font-mono text-[10px] tracking-[0.12em] text-steel uppercase">
                  {ref}
                </span>
                <p className="text-[15px] leading-snug text-sign">&ldquo;{line}&rdquo;</p>
              </div>
              <span className="w-fit shrink-0 rounded border border-halwa/25 bg-halwa/10 px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.04em] text-halwa uppercase">
                {tag}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
