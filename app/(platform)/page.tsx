import Link from 'next/link';
import { LegalLinks } from '@/components/legal/LegalPage';
import { ArrowRight, ChefHat, Cookie, ShoppingBag, Sparkles, Store } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: Store,
    title: 'Multi-shop slug routing',
    description: 'Dedicated storefronts under /s/[slug] with per-shop theme presets, fonts, slots, and zones.',
  },
  {
    icon: ShoppingBag,
    title: '4 native order styles',
    description: 'Mix-and-match boxes, customisable cakes, quick daily packs, and custom cake quote enquiries.',
  },
  {
    icon: ChefHat,
    title: 'Live kitchen board',
    description: 'Cross-tab order flow, UPI payment tracking, quote-to-order conversion, and prep list.',
  },
];

export default function PlatformPage() {
  return (
    <main className="min-h-screen bg-cream text-ink">
      <div className="mx-auto flex max-w-5xl flex-col gap-12 px-6 py-16 sm:py-24">
        <header className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-primary/60 px-3.5 py-1.5 text-xs font-medium tracking-wide">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>{'{PLATFORM}'} • Interactive Demo Showcase</span>
          </div>

          <h1 className="max-w-3xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Commission-free pre-orders for Kochi bakeries and destination cafés.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-ink/80 sm:text-lg">
            One platform codebase powering distinct bakery storefronts—complete with GSAP scroll
            choreography, studio cut-outs, IST lead-time gates, WhatsApp + UPI confirmation, and a
            real-time kitchen prep board.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href="/s/candy-demo"
              className="inline-flex items-center gap-2 rounded-full border border-[#3B2118]/20 bg-[#F4DCE2] px-6 py-3 text-sm font-semibold text-[#3B2118] shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
            >
              <Cookie className="h-4 w-4 text-[#A64467]" />
              <span>Candy Crumb Studio Showcase (Demo)</span>
            </Link>

            <Link
              href="/s/eroor-demo"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-cream shadow-[var(--shadow-warm)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span>Eroor Café Template (Fresh)</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/s/candy-demo/kitchen"
              className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-butter/70 px-6 py-3 text-sm font-medium text-ink transition-colors duration-200 hover:bg-butter"
            >
              <ChefHat className="h-4 w-4 text-accent" />
              <span>Open Kitchen Board</span>
            </Link>

            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink px-6 py-3 text-sm font-semibold text-ink transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span>Start free</span>
            </Link>

            <Link href="/login" className="text-sm font-semibold underline underline-offset-4">
              Baker login
            </Link>

            <Link href="/themes" className="text-sm font-semibold underline underline-offset-4">
              See the 10 shop designs
            </Link>
          </div>
        </header>

        <section className="grid gap-5 sm:grid-cols-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="reveal rounded-[var(--radius-card)] border border-ink/10 bg-butter/40 p-6 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-ink">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="font-heading text-lg font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink/75">{item.description}</p>
              </div>
            );
          })}
        </section>

        <footer className="border-t border-ink/10 pt-6 text-xs text-ink/75">
          Try <code className="rounded bg-butter px-1.5 py-0.5">/s/candy-demo</code> (Candy Crumb
          Studio showcase) or <code className="rounded bg-butter px-1.5 py-0.5">/s/eroor-demo</code> (Fresh
          Eroor café template). Both run from one codebase and config.
          <LegalLinks lead="Read our" className="mt-2" />
        </footer>
      </div>
    </main>
  );
}
