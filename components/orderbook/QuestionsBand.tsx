import { Plus } from 'lucide-react';
import { QUESTIONS } from '@/components/landing/faq-questions';
import { WhatsAppContact } from '@/components/landing/WhatsAppContact';

/** Questions bakers ask, on ruled lines, each opening in place; a person to ask at the end. */
export function QuestionsBand() {
  return (
    <section aria-labelledby="faq-title" className="ob-section ob-band-pink ob-on-light">
      <div className="ob-wrap grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <h2 id="faq-title" className="ob-h2">
            Questions bakers ask us.
          </h2>
          <p className="ob-lede mt-5 text-[var(--ob-pink-ink)]">Another question? Ask the person who built it.</p>
          <div className="mt-6 font-semibold text-[var(--ob-ink)] [&_a]:rounded-[10px] [&_a]:border-[var(--ob-ink)] [&_a]:bg-transparent [&_a]:hover:bg-white">
            <WhatsAppContact variant="block" />
          </div>
        </div>
        <div className="border-t-[1.5px] border-[var(--ob-pink-ink)]/30">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q} className="group border-b-[1.5px] border-[var(--ob-pink-ink)]/30">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.1rem] font-bold [&::-webkit-details-marker]:hidden">
                {q}
                <Plus className="h-5 w-5 shrink-0 text-[var(--ob-blue)] transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="max-w-[38rem] pb-5 text-[var(--ob-pink-ink)]">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
