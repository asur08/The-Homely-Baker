'use client';

import { useState } from 'react';
import { BRAND_NAME } from '@/lib/brand';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';
import { Eyebrow, sectionTitle } from '@/components/landing/Decor';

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

/** Rounded question pills that open one at a time, with a person to ask at the end. */
export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="relative z-[1] mx-auto flex max-w-[900px] flex-col gap-6 px-5 pt-20 pb-10 sm:px-6">
      <div className="bk-rise flex flex-col items-center gap-2 text-center">
        <Eyebrow>questions bakers ask</Eyebrow>
        <h2 className={sectionTitle}>Good questions, warm answers</h2>
      </div>

      <div className="flex flex-col gap-4">
        {QUESTIONS.map(({ q, a }, idx) => {
          const isOpen = openIndex === idx;
          const panelId = `faq-panel-${idx}`;
          const buttonId = `faq-button-${idx}`;
          return (
            <div key={q} className="bk-faq rounded-[28px] border-[2.5px] border-bk-ink bg-white px-6 py-1">
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 py-3 text-left text-lg font-extrabold text-bk-ink"
              >
                <span>{q}</span>
                <span
                  aria-hidden="true"
                  className={`bk-plus text-2xl leading-none text-bk-terra ${isOpen ? '[transform:rotate(45deg)]' : ''}`}
                >
                  +
                </span>
              </button>
              <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!isOpen}>
                <p className="bk-answer max-w-[65ch] pb-5 text-base leading-[1.6] text-bk-cocoa">{a}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-3 pt-4 text-center">
        <p className="text-base font-bold text-bk-cocoa">Another question? Ask the person who built it.</p>
        <WhatsAppContact variant="block" />
      </div>
    </section>
  );
}
