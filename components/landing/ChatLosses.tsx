import { BRAND_NAME } from '@/lib/brand';

const LOST = [
  'Sorry, did you mean this Saturday or next?',
  'Oh no, you wanted "Happy Birthday Ammu" on it?',
  'Reminder: could you send the advance today?',
];

/** Why a link beats a long chat: the three mistakes every home baker knows. */
export function ChatLosses() {
  return (
    <section className="bg-glass">
      <div className="mx-auto grid max-w-[1120px] gap-10 px-5 py-18 sm:px-8 lg:grid-cols-2 lg:items-center lg:py-28">
        <div className="reveal">
          <h2 className="font-heading text-[2.125rem] leading-[1.05] font-extrabold tracking-[-0.02em] sm:text-[2.875rem]">
            Chats are great for talking. Not for keeping orders.
          </h2>
          <p className="mt-5 max-w-[32rem] text-[17px] leading-[1.55] text-steel sm:text-lg">
            Dates get mixed up, the message for the cake is buried 40 messages up, and advances go unpaid. {BRAND_NAME}{' '}
            asks every customer the same questions, in the same order, so nothing slips.
          </p>
        </div>
        <ul className="reveal flex flex-col gap-3" aria-label="Messages that go wrong in chats">
          {LOST.map((line, i) => (
            <li
              key={line}
              className={`max-w-[26rem] rounded-2xl bg-white px-4 py-3 text-[15px] text-sign/70 line-through decoration-halwa decoration-2 ${
                i % 2 ? 'self-end rounded-br-md' : 'self-start rounded-bl-md'
              }`}
            >
              {line}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
