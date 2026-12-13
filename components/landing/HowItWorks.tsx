import { BellRing, ClipboardList, MessageCircle } from 'lucide-react';
import { InstagramIcon } from '@/components/ui/BrandIcons';
import { BentoGrid, BentoGridItem } from '@/components/ui/BentoGrid';
import { sampleOrderLink } from '@/lib/brand';

/** Three architectural steps from sign-up to first confirmed order using re-skinned BentoGrid. */
export function HowItWorks() {
  const link = sampleOrderLink();

  return (
    <section className="mx-auto max-w-[1160px] px-5 py-20 sm:px-8 lg:py-28">
      <div className="hairline-draw mb-8 h-px w-full bg-sign/15" aria-hidden="true" />
      <div className="reveal flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-[42rem]">
          <p className="font-mono text-[11px] tracking-[0.14em] text-steel uppercase">
            02 · Workflow Architecture
          </p>
          <h2 className="font-heading mt-3 text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] text-sign sm:text-[2.75rem]">
            From sign-up to your first order in <em className="font-normal italic text-sienna">three steps</em>
          </h2>
        </div>
        <p className="max-w-[22rem] text-sm leading-relaxed text-steel">
          No spreadsheets, no DM chasing. Every pre-order lands with slot, plaque text, and UPI advance ready.
        </p>
      </div>

      <BentoGrid className="reveal mt-10">
        <BentoGridItem
          indexLabel="Step 01"
          icon={<ClipboardList className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />}
          title="Set up your shop in about 5 minutes"
          description="Add your shop name, WhatsApp number, UPI ID, notice days and your first items (up to 10 to start)."
          footerLabel="Setup time · ~5 min"
          header={
            <div className="space-y-1.5 text-xs">
              {['Shop name', 'WhatsApp number', 'UPI ID', 'Notice days'].map((field) => (
                <div
                  key={field}
                  className="flex items-center justify-between rounded border border-sign/12 bg-paper px-3 py-2 font-mono text-steel"
                >
                  <span>{field}</span>
                  <span className="text-[10px] tracking-[0.1em] uppercase opacity-60">Required</span>
                </div>
              ))}
            </div>
          }
        />

        <BentoGridItem
          indexLabel="Step 02"
          icon={<MessageCircle className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />}
          title="Put your link where customers already are"
          description="Add it to your Instagram bio and send it in WhatsApp replies. Customers order without downloading anything."
          footerLabel="Zero app downloads"
          header={
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2.5 rounded border border-sign/12 bg-paper px-3 py-2.5">
                <InstagramIcon className="h-4 w-4 shrink-0 text-sienna" />
                <span className="truncate font-mono font-medium text-sienna">{link}</span>
              </div>
              <div className="flex items-center gap-2.5 rounded border border-sign/12 bg-paper px-3 py-2.5">
                <MessageCircle className="h-4 w-4 shrink-0 text-sienna" aria-hidden="true" />
                <span className="truncate text-steel">Order here: {link}</span>
              </div>
            </div>
          }
        />

        <BentoGridItem
          indexLabel="Step 03"
          icon={<BellRing className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />}
          title="Orders land on your board with a sound"
          description="Each one arrives with the date, slot, flavour and message filled in. Mark it paid, baking or ready."
          footerLabel="Live IST bake schedule"
          header={
            <div className="space-y-1.5 text-xs">
              {[
                ['Sat · 4–6 PM', 'Chocolate truffle', true],
                ['Sat · 6–8 PM', 'Plum cake', false],
                ['Sun · 10–12 AM', 'Brownie box', false],
              ].map(([when, what, fresh]) => (
                <div
                  key={String(when)}
                  className="flex items-center justify-between gap-2 rounded border border-sign/12 bg-paper px-3 py-2"
                >
                  <span className="truncate">
                    <span className="font-mono font-medium text-sign tabular-nums">{when}</span>{' '}
                    <span className="text-steel">{what}</span>
                  </span>
                  {fresh && <BellRing className="h-3.5 w-3.5 shrink-0 text-sienna" aria-label="New" />}
                </div>
              ))}
            </div>
          }
        />
      </BentoGrid>
    </section>
  );
}
