import type { Metadata } from 'next';
import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { THEME_DESIGNS, THEME_IDS, type ThemeMood } from '@/lib/themes';
import { ThemeSample } from '@/components/themes/ThemeSample';
import { BRAND_NAME } from '@/lib/brand';
import { LandingNav } from '@/components/landing/LandingNav';

export const metadata: Metadata = {
  title: `Shop designs — ${BRAND_NAME}`,
  description: 'Ten looks for your bakery page, from formal to playful.',
};

const GROUPS: { mood: ThemeMood; title: string; blurb: string }[] = [
  { mood: 'formal', title: 'Formal', blurb: 'Quiet colours and fine type, for patisseries and gifting.' },
  { mood: 'semi-formal', title: 'Semi-formal', blurb: 'Warm and polished, for cafés and everyday bakes.' },
  { mood: 'playful', title: 'Playful', blurb: 'Bright and round, for home bakers and kids’ cakes.' },
];

const idsFor = (mood: ThemeMood) => THEME_IDS.filter((id) => THEME_DESIGNS[id].mood === mood);

/** The gallery of shop designs. Each card is a small live storefront in that design. */
export default function ThemesPage() {
  const canTry = !isLiveMode();
  return (
    <main className="min-h-screen text-ink">
      <LandingNav />
      <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
        <header className="max-w-2xl">
          <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Choose a look for your shop</h1>
          <p className="mt-4 text-base leading-relaxed text-ink/80">
            Ten designs, each with its own colours, typefaces and shapes. Your menu, prices and photos stay the same;
            only the look changes. You can switch any time in Settings.
          </p>
        </header>

        {GROUPS.map((group) => (
          <section key={group.mood} className="mt-14" aria-labelledby={`group-${group.mood}`}>
            <h2 id={`group-${group.mood}`} className="font-display text-2xl font-extrabold">
              {group.title}
            </h2>
            <p className="mt-1 text-sm text-ink/70">{group.blurb}</p>
            <ul
              className={`mt-6 grid gap-6 sm:grid-cols-2 ${idsFor(group.mood).length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}
            >
              {idsFor(group.mood).map((id) => {
                const design = THEME_DESIGNS[id];
                return (
                  <li key={id} data-testid={`theme-card-${id}`} className="reveal flex flex-col">
                    <div className="overflow-hidden rounded-2xl border border-ink/15 shadow-[0_18px_40px_-28px_rgb(0_0_0/0.45)]">
                      <ThemeSample design={design} />
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold">{design.name}</h3>
                        <p className="mt-0.5 text-sm leading-snug text-ink/75">{design.description}</p>
                      </div>
                      {canTry && (
                        <Link
                          href={`/themes/try/${id}`}
                          prefetch={false}
                          className="shrink-0 rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-semibold hover:bg-butter"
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
