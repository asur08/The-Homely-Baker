import type { Metadata } from 'next';
import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { THEME_DESIGNS, THEME_IDS, type ThemeMood } from '@/lib/themes';
import { ThemeSample } from '@/components/themes/ThemeSample';
import { BRAND_NAME } from '@/lib/brand';
import { LandingNav } from '@/components/landing/LandingNav';

export const metadata: Metadata = {
  title: `Shop designs — ${BRAND_NAME}`,
  description: 'Twelve editorial looks for your bakery page, from formal patisserie to warm modern craft.',
};

const GROUPS: { mood: ThemeMood; title: string; blurb: string }[] = [
  { mood: 'formal', title: 'Formal · Haute Pâtisserie', blurb: 'High-contrast Roman serifs and quiet tones for celebration cakes and gifting.' },
  { mood: 'semi-formal', title: 'Semi-formal · Provenance & Café', blurb: 'Unhurried botanical palettes for everyday bakehouses and roastery counters.' },
  { mood: 'playful', title: 'Warm Modern Craft', blurb: 'Expressive character and sunlit paper tones for contemporary home kitchens.' },
];

const idsFor = (mood: ThemeMood) => THEME_IDS.filter((id) => THEME_DESIGNS[id].mood === mood);

/** The gallery of 12 shop designs. Each card renders a live mini-storefront in that edition. */
export default function ThemesPage() {
  const canTry = !isLiveMode();
  return (
    <main className="min-h-screen text-sign">
      <LandingNav />
      <div className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 sm:py-16">
        <header className="max-w-2xl border-b border-sign/12 pb-8">
          <p className="font-mono text-[11px] tracking-[0.14em] text-steel uppercase">
            12 Curated Storefront Editions
          </p>
          <h1 className="font-heading mt-3 text-4xl leading-[1.02] font-semibold tracking-[-0.025em] sm:text-5xl">
            Choose a <em className="font-normal italic text-sienna">look</em> for your shop
          </h1>
          <p className="mt-4 text-[16px] leading-[1.6] text-steel">
            Twelve curated editions, each with its own colour hierarchy, editorial typeface pairing, and tactile feel.
            Your menu, prices, and photos stay identical—switch any time in Settings.
          </p>
        </header>

        {GROUPS.map((group) => (
          <section key={group.mood} className="mt-14" aria-labelledby={`group-${group.mood}`}>
            <h2 id={`group-${group.mood}`} className="font-heading text-2xl font-semibold sm:text-3xl">
              {group.title}
            </h2>
            <p className="mt-1 text-sm text-steel">{group.blurb}</p>
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {idsFor(group.mood).map((id) => {
                const design = THEME_DESIGNS[id];
                return (
                  <li key={id} data-testid={`theme-card-${id}`} className="reveal flex flex-col">
                    <div className="atelier-card-hover overflow-hidden rounded border border-sign/15 shadow-[0_18px_40px_-28px_rgb(24_19_16/0.35)]">
                      <ThemeSample design={design} />
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-heading text-lg font-semibold text-sign">{design.name}</h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-steel">{design.description}</p>
                      </div>
                      {canTry && (
                        <Link
                          href={`/themes/try/${id}`}
                          prefetch={false}
                          className="shrink-0 rounded border border-sign/25 bg-ivory px-3 py-1.5 font-mono text-[11px] font-medium text-sign transition-colors hover:border-sign hover:bg-cinnamon"
                        >
                          Try it
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
