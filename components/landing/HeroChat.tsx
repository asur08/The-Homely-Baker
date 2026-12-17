import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { BRAND_NAME } from '@/lib/brand';
import { formatInr } from '@/lib/format';

type Line = { from: 'customer' | 'baker'; text: string; time: string; snag?: { tag: string; tone: string } };

/** A made-up chat about one cake order, with the snags every home baker knows popping up mid-chat. */
const CHAT: Line[] = [
  { from: 'customer', text: 'Hi! Can I order a chocolate cake for Saturday?', time: '9:02' },
  { from: 'baker', text: 'Sure! 1 kg or 1.5 kg? Pickup or delivery?', time: '9:10' },
  {
    from: 'customer',
    text: '1 kg, pickup. How much is it? Can it be eggless?',
    time: '9:41',
    snag: { tag: 'Price asked again', tone: 'bg-bk-butter text-bk-honey-ink' },
  },
  {
    from: 'baker',
    text: `${formatInr(130000)}. Sorry, this Saturday or next?`,
    time: '11:15',
    snag: { tag: 'Date mix-up', tone: 'bg-bk-rose-tint text-bk-rose-ink' },
  },
  {
    from: 'customer',
    text: 'This one! Did you see the name I sent for the cake?',
    time: '11:32',
    snag: { tag: 'Message buried', tone: 'bg-bk-mint text-bk-mint-ink' },
  },
];

const ORDER_DELAY = 0.7 + CHAT.length * 0.55 + 0.5;
const at = (s: number) => ({ '--bk-delay': `${s}s` }) as CSSProperties;

/**
 * The first-screen drawing: a phone with a customer and baker going back and forth about one cake
 * in a generic green chat app, then the same order arriving as one neat card from the shop link.
 * The messages appear one by one; with reduced motion everything is simply shown.
 */
export function HeroChat() {
  return (
    <div
      role="img"
      aria-label={`A chat on a phone: a customer asks for a 1 kg eggless chocolate cake for Saturday, asks the price twice, the baker mixes up which Saturday and misses the name for the cake. Then a new order pops up from ${BRAND_NAME} with everything filled in: chocolate truffle, 1 kg, eggless, this Saturday 4 to 6 PM, pickup, Happy Birthday Ammu on the cake, and the advance paid by UPI.`}
      className="relative mx-auto w-full max-w-[400px] pb-[150px]"
    >
      <div aria-hidden="true" className="bk-glow absolute top-6 left-1/2 aspect-square w-[440px] max-w-[110%] -translate-x-1/2 rounded-full" />

      {/* The phone */}
      <div
        aria-hidden="true"
        className="relative mx-auto w-[310px] max-w-full overflow-hidden rounded-[44px] border-[3px] border-bk-ink bg-white p-2 shadow-[0_8px_0_var(--color-bk-ink)] sm:w-[330px]"
      >
        <div className="overflow-hidden rounded-[36px] bg-[#EFE7DD]">
          {/* Generic green chat header */}
          <div className="flex items-center gap-2.5 bg-[#2F7D5B] px-4 pt-5 pb-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bk-pink font-bake text-base font-bold text-bk-ink">
              P
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[15px] font-extrabold">Priya</span>
              <span className="block text-[12px] text-white/80">asking about a cake</span>
            </span>
          </div>

          <ul className="flex flex-col gap-2.5 px-3 pt-3 pb-14 text-[13.5px] leading-snug text-bk-ink">
            {CHAT.map(({ from, text, time, snag }, i) => (
              <li
                key={text}
                className={`bk-msg flex flex-col gap-1 ${from === 'baker' ? 'items-end' : 'items-start'}`}
                style={at(0.7 + i * 0.55)}
              >
                <span
                  className={`max-w-[85%] px-3 py-2 shadow-[0_1px_0_rgba(59,34,24,0.15)] ${
                    from === 'baker' ? 'rounded-[16px_16px_4px_16px] bg-[#D9F4C7]' : 'rounded-[16px_16px_16px_4px] bg-white'
                  }`}
                >
                  {text}
                  <span className="ml-2 align-bottom text-[10.5px] text-bk-umber">{time}</span>
                </span>
                {snag && (
                  <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold ${snag.tone}`}>{snag.tag}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* The fix: the same order, arriving as one card from the shop link */}
      <div
        aria-hidden="true"
        className="bk-order absolute right-0 bottom-0 left-0 mx-auto w-[300px] max-w-[96%] rotate-[-2deg] rounded-[26px] border-[2.5px] border-bk-ink bg-white px-5 py-4 shadow-[0_6px_0_var(--color-bk-ink)] sm:left-auto sm:-right-2"
        style={at(ORDER_DELAY)}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-hand text-[22px] leading-none text-bk-terra">new order</span>
          <span className="rounded-full bg-bk-mint px-2.5 py-1 text-[11.5px] font-extrabold text-bk-mint-ink">
            via {BRAND_NAME}
          </span>
        </div>
        <p className="bk-soft mt-1.5 font-bake text-[18px] leading-tight font-bold text-bk-ink">
          Chocolate truffle cake
        </p>
        <p className="mt-1 text-[13px] text-bk-cocoa">1 kg · eggless · pickup</p>
        <p className="text-[13px] text-bk-cocoa">This Saturday · 4 to 6 PM</p>
        <p className="text-[13px] text-bk-cocoa">On the cake: &ldquo;Happy Birthday Ammu&rdquo;</p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-bk-mint px-3 py-1 text-[12.5px] font-extrabold text-bk-mint-ink">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Advance {formatInr(65000)} paid by UPI
        </p>
      </div>
    </div>
  );
}
