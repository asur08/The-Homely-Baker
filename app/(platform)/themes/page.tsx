import type { Metadata } from 'next';
import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { THEME_DESIGNS, THEME_IDS, type ThemeMood } from '@/lib/themes';
import { ThemeSample } from '@/components/themes/ThemeSample';
import { BRAND_NAME } from '@/lib/brand';
import { WarmPage } from '@/components/landing/WarmPage';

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
    <WarmPage
      note="pick your look"
      title="Choose a look for your shop"
      band="butter"
      intro={
        <p>
          Twelve designs, each with its own colours, fonts and feel. Your menu, prices and photos stay the same, and you
          can switch any time in Settings.
        </p>
      }
      cta
    >
      {GROUPS.map((group) => (
        <section key={group.mood} className="mt-10 first:mt-4" aria-labelledby={`group-${group.mood}`}>
          <h2 id={`group-${group.mood}`} className="bk-soft font-bake text-2xl font-bold text-bk-ink sm:text-3xl">
            {group.title}
          </h2>
          <p className="mt-1 text-[15px] text-bk-cocoa">{group.blurb}</p>
          <ul className="bk-stagger mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {idsFor(group.mood).map((id) => {
              const design = THEME_DESIGNS[id];
              return (
                <li
                  key={id}
                  data-testid={`theme-card-${id}`}
                  className="bk-rise bk-card flex flex-col rounded-[32px] bg-white p-3 shadow-[0_22px_44px_-26px_rgba(59,34,24,0.45)]"
                >
                  <div className="overflow-hidden rounded-[24px]">
                    <ThemeSample design={design} />
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-3 px-2 pb-2">
                    <div>
                      <h3 className="bk-soft font-bake text-lg font-bold text-bk-ink">{design.name}</h3>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-bk-cocoa">{design.description}</p>
                    </div>
                    {canTry && (
                      <Link href={`/themes/try/${id}`} prefetch={false} className="btn-quiet bk-small shrink-0">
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
    </WarmPage>
  );
}
