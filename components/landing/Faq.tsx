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

/** Answers to the worries bakers raise before signing up, with explicit aria-expanded state. */
export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="mx-auto max-w-[1120px] px-5 py-18 sm:px-8 lg:py-28">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <h2 className="font-heading text-[1.875rem] leading-[1.12] font-semibold tracking-[-0.01em] sm:text-[2.375rem]">
          Questions bakers ask
        </h2>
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
                    className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 rounded-lg py-4 text-left font-heading text-lg font-semibold"
                  >
                    <span>{q}</span>
                    <span
                      aria-hidden="true"
                      className={`text-2xl leading-none transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`}
                    >
                      +
                    </span>
                  </button>
                  <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!isOpen}>
                    <p className="max-w-[68ch] pb-5 text-[16px] leading-[1.55] text-steel">{a}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-8">
            <p className="text-[16px]">Another question? Ask the person who built it.</p>
            <div className="mt-3">
              <WhatsAppContact variant="block" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
