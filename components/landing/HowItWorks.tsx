import { BellRing, MessageCircle } from 'lucide-react';
import { InstagramIcon } from '@/components/ui/BrandIcons';
import { sampleOrderLink } from '@/lib/brand';

/** The three real steps from sign-up to the first order, each with a tiny picture of that step. */
export function HowItWorks() {
  const link = sampleOrderLink();
  const steps = [
    {
      title: 'Set up your shop in about 5 minutes',
      body: 'Add your shop name, WhatsApp number, UPI ID, notice days and your first items (up to 10 to start).',
      picture: (
        <div className="space-y-2 text-sm">
          {['Shop name', 'WhatsApp number', 'UPI ID', 'Notice days'].map((field) => (
            <div key={field} className="rounded-xl border border-sign/15 bg-white px-3 py-2">
              <span className="text-steel">{field}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'Put your link where customers already are',
      body: 'Add it to your Instagram bio and send it in WhatsApp replies. Customers order without downloading anything.',
      picture: (
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 rounded-xl border border-sign/15 bg-white px-3 py-2">
            <InstagramIcon className="h-4 w-4 shrink-0 text-halwa" />
            <span className="truncate font-semibold text-cardamom">{link}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-sign/15 bg-white px-3 py-2">
            <MessageCircle className="h-4 w-4 shrink-0 text-cardamom" aria-hidden="true" />
            <span className="truncate">Order here: {link}</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Orders land on your board with a sound',
      body: 'Each one arrives with the date, slot, flavour and message filled in. Mark it paid, baking or ready.',
      picture: (
        <div className="space-y-2 text-sm">
          {[
            ['Sat, 4–6 PM', 'Chocolate truffle', true],
            ['Sat, 6–8 PM', 'Plum cake', false],
            ['Sun, 10–12 AM', 'Brownie box', false],
          ].map(([when, what, fresh]) => (
            <div key={String(when)} className="flex items-center justify-between gap-2 rounded-xl border border-sign/15 bg-white px-3 py-2">
              <span>
                <span className="font-semibold">{when}</span> <span className="text-steel">{what}</span>
              </span>
              {fresh && <BellRing className="h-4 w-4 shrink-0 text-halwa" aria-label="New" />}
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <section className="mx-auto max-w-[1120px] px-5 py-18 sm:px-8 lg:py-28">
      <h2 className="reveal max-w-[40rem] font-heading text-[2.125rem] leading-[1.05] font-extrabold tracking-[-0.02em] sm:text-[2.875rem]">
        From sign-up to your first order in three steps
      </h2>
      <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
        {steps.map((step, i) => (
          <li key={step.title} className="reveal flex flex-col">
            <span aria-hidden="true" className="font-heading text-6xl leading-none font-extrabold text-chip [-webkit-text-stroke:2px_var(--color-sign)]">
              {i + 1}
            </span>
            <h3 className="mt-4 font-heading text-xl font-extrabold">{step.title}</h3>
            <p className="mt-2 text-[16px] leading-[1.55] text-steel">{step.body}</p>
            <div className="mt-5 rounded-3xl bg-glass p-4">{step.picture}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
