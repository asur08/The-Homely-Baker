'use client';

import { useEffect, useRef, useState } from 'react';
import { OrderSlip } from '@/components/orderbook/OrderSlip';

/** The same order as it usually arrives: one question at a time, across a long chat. */
const CHAT: { from: 'them' | 'you'; text: string }[] = [
  { from: 'them', text: 'Hi! Can I get a chocolate cake for Saturday? 1 kg, eggless please' },
  { from: 'you', text: 'Yes! This Saturday or next?' },
  { from: 'them', text: 'This one. Can you write “Happy Birthday Ammu” on it?' },
  { from: 'you', text: 'Sure. Pickup between 4 and 6?' },
  { from: 'them', text: 'Perfect. How much, and where do I send the advance?' },
];

/**
 * The page's one moment: as the section comes into view, each chat message is struck through and
 * the matching line on the slip gets a tick. With reduced motion it simply shows the finished state.
 */
export function ChatToSlip() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setOn(true);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="how" aria-labelledby="chat-title" className="ob-section ob-band-paper ob-on-light scroll-mt-4">
      <div className="ob-wrap">
        <div className="max-w-[44rem]">
          <h2 id="chat-title" className="ob-h2">
            Five messages in, and still no order.
          </h2>
          <p className="ob-lede mt-5 text-[var(--ob-muted)]">
            Chats are lovely for chatting. On your link, the customer fills in the order once, and it reaches you as a
            slip with nothing missing.
          </p>
        </div>
        <div ref={ref} data-moment data-on={on || undefined} className="mt-14 grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
          <ol aria-label="The same order in a chat" className="flex flex-col gap-3">
            {CHAT.map((m, i) => (
              <li key={m.text} className={`ob-chat-done flex ${m.from === 'you' ? 'justify-end' : ''}`} style={{ ['--i' as string]: i }}>
                <span
                  className={`max-w-[85%] rounded-[16px] px-4 py-2.5 text-[1rem] shadow-[0_1px_2px_rgb(16_26_51/0.08)] ${
                    m.from === 'you' ? 'rounded-br-[4px] bg-[#DCEBDD]' : 'rounded-bl-[4px] bg-white'
                  }`}
                >
                  <span className="ob-strike">{m.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="lg:pt-2">
            <OrderSlip shop="Your shop name" ticks />
          </div>
        </div>
      </div>
    </section>
  );
}
