import type { ReactNode } from 'react';
import { WarmPage } from '@/components/landing/WarmPage';

export interface LegalSection {
  heading: string;
  body: ReactNode;
}

interface LegalPageProps {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}

/** Plain-language legal page on the main site (Terms, Privacy), in the warm platform frame. */
export function LegalPage({ title, updated, intro, sections }: LegalPageProps) {
  return (
    <WarmPage note="in plain words" title={title} band="mint" width="medium" intro={<p>Last updated {updated}</p>}>
      <article className="space-y-7 rounded-[32px] bg-white p-6 text-[16px] leading-[1.7] text-bk-cocoa shadow-[0_22px_44px_-26px_rgba(59,34,24,0.45)] sm:p-10">
        <p className="rounded-[20px] bg-bk-butter px-4 py-3 text-[14px] font-bold text-bk-honey-ink">
          Draft for the pilot. A lawyer should check this page before public launch.
        </p>
        <div className="text-[17px] text-bk-ink">{intro}</div>
        {sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="bk-soft font-bake text-[1.4rem] font-bold text-bk-ink">{section.heading}</h2>
            <div className="space-y-3">{section.body}</div>
          </section>
        ))}
      </article>
    </WarmPage>
  );
}

// Kept here too so existing imports keep working.
export { LegalLinks } from '@/components/legal/LegalLinks';
