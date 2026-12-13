'use client';

import { useState, type CSSProperties } from 'react';
import { BellRing, RotateCcw } from 'lucide-react';
import { FadeImage } from '@/components/landing/FadeImage';
import orderOptions from '@/public/landing/order-options.png';

const at = (seconds: number) => ({ '--at': `${seconds}s` }) as CSSProperties;

/**
 * The hero's orchestrated moment: an espresso-framed live baking ledger showing
 * a WhatsApp request turning into a structured pre-order and UPI confirmation.
 */
export function HeroChat({ orderLink }: { orderLink: string }) {
  const [run, setRun] = useState(0);

  return (
    <div className="relative">
      <div
        key={run}
        data-testid="hero-chat"
        className="relative flex flex-col gap-3.5 rounded-lg border border-brass/30 bg-espresso p-5 text-bone shadow-[0_28px_56px_-28px_rgba(24,19,16,0.55)] sm:p-6"
        role="img"
        aria-label={`A customer asks for a cake on WhatsApp, the baker replies with the order link ${orderLink}, the customer orders on the page, and the filled-in order arrives on the baker's kitchen board.`}
      >
        <div className="flex items-center justify-between border-b border-bone/12 pb-3 font-mono text-[11px] tracking-[0.14em] text-bone/70 uppercase">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brass" aria-hidden="true" />
            Live Baking Ledger
          </span>
          <span className="tabular-nums">SAT · 16:00 IST</span>
        </div>

        {/* WhatsApp inquiry + link reply */}
        <div className="grid gap-2.5">
          <div data-bubble className="max-w-[88%] self-start rounded border border-bone/12 bg-bone/[0.06] px-3.5 py-2.5 text-[14px] leading-relaxed text-bone/95">
            <span className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-brass uppercase">
              01 · Customer Inquiry
            </span>
            &ldquo;Hi! Can I get a 1 kg chocolate truffle cake for Saturday evening?&rdquo;
          </div>
          <div data-bubble className="max-w-[88%] self-end rounded border border-brass/35 bg-bone/[0.1] px-3.5 py-2.5 text-[14px] leading-relaxed text-bone">
            <span className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-brass uppercase">
              02 · Your Order Link
            </span>
            Yes — pick your slot and options here:
            <span className="mt-1.5 block w-fit rounded border border-brass/40 bg-espresso px-2.5 py-1 font-mono text-xs font-medium text-brass">
              {orderLink}
            </span>
          </div>
        </div>

        {/* Customer selection frame */}
        <div className="hero-step flex items-center gap-4 border-t border-bone/12 pt-3.5" style={at(0.15)}>
          <div className="w-[104px] shrink-0 overflow-hidden rounded-xl border border-brass/35 bg-espresso p-1 sm:w-[116px]">
            <FadeImage
              src={orderOptions}
              alt="The order page on a phone: picking the weight, flavour and the message on the cake."
              sizes="120px"
              className="block h-auto w-full rounded-lg"
            />
          </div>
          <div className="space-y-1">
            <span className="block font-mono text-[10px] tracking-[0.12em] text-brass uppercase">
              03 · Customer Configures
            </span>
            <p className="text-[14px] leading-relaxed text-bone/85">
              Weight, flavour, cake plaque message, and a date your kitchen has capacity for.
            </p>
          </div>
        </div>

        {/* Structured order ledger row */}
        <div
          className="hero-step rounded border border-sign/15 bg-ivory p-4 text-sign"
          style={at(0.45)}
        >
          <div className="flex items-center justify-between gap-3 border-b border-sign/12 pb-2.5">
            <p className="font-heading text-xl font-semibold tracking-tight">New order</p>
            <span className="flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.08em] text-sienna uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-sienna" aria-hidden="true" />
              Just now
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13.5px]">
            <dt className="font-mono text-[11px] tracking-[0.08em] text-steel uppercase">Cake</dt>
            <dd className="font-medium">Chocolate truffle · 1 kg</dd>
            <dt className="font-mono text-[11px] tracking-[0.08em] text-steel uppercase">Window</dt>
            <dd className="tabular-nums">Saturday, 4 to 6 PM · Pickup</dd>
            <dt className="font-mono text-[11px] tracking-[0.08em] text-steel uppercase">Plaque</dt>
            <dd>&ldquo;Happy Birthday Ammu&rdquo;</dd>
            <dt className="font-mono text-[11px] tracking-[0.08em] text-steel uppercase">Advance</dt>
            <dd className="font-mono text-xs font-medium text-sienna tabular-nums">
              ₹700 · UPI link sent on confirm
            </dd>
          </dl>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div
            className="hero-step-pop inline-flex items-center gap-2 rounded border border-brass/40 bg-bone/10 px-3 py-1.5 font-mono text-xs text-bone"
            style={at(0.8)}
          >
            <BellRing className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
            <span>Added to your kitchen board</span>
          </div>

          <button
            type="button"
            onClick={() => setRun((n) => n + 1)}
            className="hit-area inline-flex min-h-9 items-center gap-1.5 rounded border border-bone/20 px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] text-bone/85 uppercase transition-colors hover:border-brass hover:text-bone"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>
      </div>
    </div>
  );
}
