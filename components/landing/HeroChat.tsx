'use client';

import { useState, type CSSProperties } from 'react';
import { BellRing, Check, RotateCcw } from 'lucide-react';

const at = (seconds: number) => ({ '--at': `${seconds}s` }) as CSSProperties;

/**
 * The hero's one orchestrated moment: a customer asks in chat, the baker answers with their link,
 * and the finished order lands on the kitchen board. Plays once (CSS only); Replay plays it again.
 * With reduce motion on, it shows the finished state.
 */
export function HeroChat({ orderLink }: { orderLink: string }) {
  const [run, setRun] = useState(0);

  return (
    <div className="relative">
      <div
        key={run}
        data-testid="hero-chat"
        className="sticker relative flex flex-col gap-3 rounded-[28px] bg-chip p-4 sm:p-6"
        role="img"
        aria-label={`A customer asks for a cake on WhatsApp, the baker replies with the order link ${orderLink}, and the filled-in order arrives on the baker's kitchen board.`}
      >
        <div className="hero-step max-w-[85%] self-start rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[15px] leading-snug" style={at(0.3)}>
          Hi! Can I get a 1 kg chocolate truffle cake for Saturday evening?
        </div>

        <div className="relative self-end max-w-[85%]">
          <div
            aria-hidden="true"
            className="hero-typing absolute top-1/2 right-0 flex -translate-y-1/2 gap-1 rounded-2xl bg-white/80 px-4 py-3"
            style={at(1.1)}
          >
            <span className="h-2 w-2 rounded-full bg-steel" />
            <span className="h-2 w-2 rounded-full bg-steel" />
            <span className="h-2 w-2 rounded-full bg-steel" />
          </div>
          <div className="hero-step rounded-2xl rounded-br-md bg-[#d9f3e4] px-4 py-3 text-[15px] leading-snug" style={at(2.1)}>
            Yes! Pick your slot and pay the advance here:
            <span className="mt-1.5 block w-fit rounded-full bg-white px-3 py-1 text-sm font-semibold text-cardamom">
              {orderLink}
            </span>
          </div>
        </div>

        <div className="hero-step mt-1 rounded-2xl border-2 border-sign bg-white p-4" style={at(3.2)}>
          <div className="flex items-center justify-between gap-3">
            <p className="font-heading text-lg font-extrabold">New order</p>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-halwa">
              <span className="h-2.5 w-2.5 rounded-full bg-halwa" aria-hidden="true" />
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
            <dd className="flex items-center gap-1 font-semibold text-cardamom">
              <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" /> Paid by UPI
            </dd>
          </dl>
        </div>

        <div
          className="hero-step-pop flex items-center gap-2 self-start rounded-full bg-sign px-4 py-2 text-sm font-semibold text-white"
          style={at(4.3)}
        >
          <BellRing className="h-4 w-4 text-chip" aria-hidden="true" />
          Added to your kitchen board
        </div>
      </div>

      <button
        type="button"
        onClick={() => setRun((n) => n + 1)}
        className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-sign"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Replay
      </button>
    </div>
  );
}
