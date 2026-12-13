'use client';

import { useState } from 'react';
import { BRAND_NAME } from '@/lib/brand';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

const QUESTIONS = [
  {
    q: 'Do my customers need to download an app?',
    a: 'No. Your order page is a normal web link that opens on any phone, straight from Instagram or WhatsApp.',
  },
  {
    q: 'Do you take a cut of my orders?',
    a: 'No. There is no commission. Once you confirm an order, the customer gets a UPI link for the advance and pays you directly, to your own UPI ID.',
  },
  {
    q: 'Can I keep using WhatsApp and Instagram?',
    a: `Yes. Keep chatting with customers as you do now. When it is time to order, you send your link, and ${BRAND_NAME} keeps the details straight.`,
  },
  {
    q: 'What about my FSSAI number?',
    a: 'You add it when you sign up, and it shows on your order page.',
  },
  {
    q: 'Can I take custom cake requests?',
    a: 'Yes. Customers send their idea with a reference photo, you reply with a price and an advance, and it becomes an order on your board.',
  },
];

/** Editorial hairline FAQ accordion with explicit aria-expanded state. */
export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] text-steel uppercase">
            07 · Common Questions
          </p>
          <h2 className="font-heading mt-3 text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] text-sign sm:text-[2.75rem]">
            Questions bakers <em className="font-normal italic text-sienna">ask</em>
          </h2>
        </div>

        <div>
          <div className="divide-y divide-sign/15 border-y border-sign/15">
            {QUESTIONS.map(({ q, a }, idx) => {
              const isOpen = openIndex === idx;
              const panelId = `faq-panel-${idx}`;
              const buttonId = `faq-button-${idx}`;
              return (
                <div key={q} className="py-1">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                    className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 py-4 text-left font-heading text-xl font-semibold text-sign transition-colors hover:text-sienna"
                  >
                    <span>{q}</span>
                    <span
                      aria-hidden="true"
                      className={`font-mono text-xl leading-none text-brass transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`}
                    >
                      +
                    </span>
                  </button>
                  <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!isOpen}>
                    <p className="max-w-[65ch] pb-5 text-[15.5px] leading-[1.6] text-steel">{a}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-8">
            <p className="text-[15.5px] text-steel">Another question? Ask the person who built it.</p>
            <div className="mt-3">
              <WhatsAppContact variant="block" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
