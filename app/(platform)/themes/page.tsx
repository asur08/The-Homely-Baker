import type { Metadata } from 'next';
import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { THEME_DESIGNS, THEME_IDS, type ThemeMood } from '@/lib/themes';
import { ThemeSample } from '@/components/themes/ThemeSample';
import { BRAND_NAME } from '@/lib/brand';
import { LandingNav } from '@/components/landing/LandingNav';

export const metadata: Metadata = {
  title: `Shop designs — ${BRAND_NAME}`,
  description: 'Seven distinct storefront archetypes for your bakery page, from formal atelier to bold pop and candy.',
};

const GROUPS: { mood: ThemeMood; title: string; blurb: string }[] = [
  { mood: 'formal', title: 'Formal · Atelier & Heritage', blurb: 'Crisp editorial hairlines, nocturnal obsidian, and regional spice-ledger framing.' },
  { mood: 'semi-formal', title: 'Semi-formal · Studio & Craft', blurb: 'Tinted botanical sage and borderless roasted clay blocks for everyday bakehouses.' },
  { mood: 'playful', title: 'Playful · Bold Pop & Candy', blurb: 'Hard offset-shadow posters and pillowy pill-button candy studios with spring physics.' },
];

const idsFor = (mood: ThemeMood) => THEME_IDS.filter((id) => THEME_DESIGNS[id].mood === mood);

/** The gallery of 7 distinct Theme Archetypes. Each card renders a live mini-storefront in that archetype. */
export default function ThemesPage() {
  const canTry = !isLiveMode();
  return (
    <main className="min-h-screen text-sign">
      <LandingNav />
      <div className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 sm:py-16">
        <header className="max-w-2xl border-b border-sign/12 pb-8">
          <p className="font-mono text-[11px] tracking-[0.14em] text-steel uppercase">
            7 Distinct Storefront Archetypes
          </p>
          <h1 className="font-heading mt-3 text-4xl leading-[1.02] font-semibold tracking-[-0.025em] sm:text-5xl">
            Choose a <em className="font-normal italic text-sienna">look</em> for your shop
          </h1>
          <p className="mt-4 text-[16px] leading-[1.6] text-steel">
            Seven unmistakable storefront archetypes—each with its own ground colour, border grammar, typography voice,
            header chrome, and tactile motion. Switch any time in Settings.
          </p>
        </header>

        {GROUPS.map((group) => (
          <section key={group.mood} className="mt-14" aria-labelledby={`group-${group.mood}`}>
            <h2 id={`group-${group.mood}`} className="font-heading text-2xl font-semibold sm:text-3xl">
              {group.title}
            </h2>
            <p className="mt-1 text-sm text-steel">{group.blurb}</p>
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {idsFor(group.mood).map((id) => {
                const design = THEME_DESIGNS[id];
                return (
                  <li key={id} data-testid={`theme-card-${id}`} className="reveal flex flex-col">
                    <div
                      className="atelier-card-hover overflow-hidden border border-sign/15"
                      style={{
                        borderRadius: `${Math.min(design.radius.card, 24)}px`,
                        boxShadow: design.shadow,
                      }}
                    >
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
