'use client';

import { useState, type CSSProperties } from 'react';
import { BellRing, RotateCcw } from 'lucide-react';
import { FadeImage } from '@/components/landing/FadeImage';
import orderOptions from '@/public/landing/order-options.png';

const at = (seconds: number) => ({ '--at': `${seconds}s` }) as CSSProperties;

/**
 * The hero's one orchestrated moment: a customer asks in chat, the baker answers with their link,
 * the customer orders on the page, and the finished order lands on the kitchen board. Plays once (CSS only); Replay plays it again.
 * With reduce motion on, it shows the finished state.
 */
export function HeroChat({ orderLink }: { orderLink: string }) {
  const [run, setRun] = useState(0);

  return (
    <div className="relative">
      <div
        key={run}
        data-testid="hero-chat"
        className="sticker relative flex flex-col gap-3 rounded-[28px] bg-cinnamon p-4 sm:p-6"
        role="img"
        aria-label={`A customer asks for a cake on WhatsApp, the baker replies with the order link ${orderLink}, the customer orders on the page, and the filled-in order arrives on the baker's kitchen board.`}
      >
        {/* Both bubbles are there from the start, so the first frame already tells the story. */}
        <div data-bubble className="max-w-[85%] self-start rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[15px] leading-snug">
          Hi! Can I get a 1 kg chocolate truffle cake for Saturday evening?
        </div>
        <div data-bubble className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-mint px-4 py-3 text-[15px] leading-snug">
          Yes! Pick your slot and the cake here:
          <span className="mt-1.5 block w-fit rounded-full bg-white px-3 py-1 text-sm font-semibold text-sienna">
            {orderLink}
          </span>
        </div>

        {/* The moment in between: the customer ordering on the page. */}
        <div className="hero-step flex items-center gap-4" style={at(0.15)}>
          <div className="w-[116px] shrink-0 overflow-hidden rounded-[20px] border-[5px] border-sign bg-sign sm:w-[132px]">
            <FadeImage
              src={orderOptions}
              alt="The order page on a phone: picking the weight, flavour and the message on the cake."
              sizes="132px"
              className="block h-auto w-full rounded-[14px]"
            />
          </div>
          <p className="text-[15px] leading-snug font-medium text-sign">
            The customer picks the weight, flavour, message and a date you can bake for.
          </p>
        </div>

        <div className="hero-step mt-1 rounded-2xl border border-sign/15 bg-white p-4" style={at(0.45)}>
          <div className="flex items-center justify-between gap-3">
            <p className="font-heading text-lg font-semibold">New order</p>
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <span className="h-2.5 w-2.5 rounded-full bg-sienna" aria-hidden="true" />
              Just now
            </span>
          </div>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[15px]">
            <dt className="text-steel">Cake</dt>
            <dd>Chocolate truffle, 1 kg</dd>
            <dt className="text-steel">When</dt>
            <dd>Saturday, 4 to 6 PM, pickup</dd>
            <dt className="text-steel">On top</dt>
            <dd>&ldquo;Happy Birthday Ammu&rdquo;</dd>
            <dt className="text-steel">Advance</dt>
            <dd>₹700, UPI link goes out when you confirm</dd>
          </dl>
        </div>

        <div
          className="hero-step-pop flex items-center gap-2 self-start rounded-full bg-sign px-4 py-2 text-sm font-semibold text-white"
          style={at(0.8)}
        >
          <BellRing className="h-4 w-4 text-cinnamon" aria-hidden="true" />
          Added to your kitchen board
        </div>
      </div>

      <button
        type="button"
        onClick={() => setRun((n) => n + 1)}
        className="hit-area absolute right-3 bottom-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-sign shadow-xs"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Replay
      </button>
    </div>
  );
}
