import Link from 'next/link';
import type { ReactNode } from 'react';
import { BRAND_NAME } from '@/lib/brand';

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

/** Plain-language legal page on the main site (Terms, Privacy). */
export function LegalPage({ title, updated, intro, sections }: LegalPageProps) {
  return (
    <main className="min-h-screen bg-cream text-ink">
      <article className="mx-auto max-w-2xl space-y-6 px-6 py-12 text-sm leading-relaxed">
        <p>
          <Link href="/" className="text-xs font-semibold underline">
            ← {BRAND_NAME}
          </Link>
        </p>
        <header className="space-y-2">
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          <p className="text-xs text-ink/75">Last updated {updated}</p>
          <p className="rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-xs font-medium text-accent-ink">
            Draft for the pilot. A lawyer should check this page before public launch.
          </p>
        </header>
        <div className="text-ink/85">{intro}</div>
        {sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="font-display text-lg font-semibold">{section.heading}</h2>
            <div className="space-y-2 text-ink/85">{section.body}</div>
          </section>
        ))}
        <footer className="border-t border-ink/10 pt-4 text-xs">
          <LegalLinks />
        </footer>
      </article>
    </main>
  );
}

interface LegalLinksProps {
  /** Text before the links, e.g. "By placing this order you agree to our". */
  lead?: string;
  className?: string;
}

/**
 * Links to the Terms and Privacy pages. Plain <a> tags with absolute paths, so they reach the
 * main site from personal shop links too (the middleware sends /terms and /privacy there).
 */
export function LegalLinks({ lead, className = '' }: LegalLinksProps) {
  return (
    <p className={`flex flex-wrap items-center gap-x-1.5 ${className}`}>
      {lead ? <span>{lead}</span> : null}
      <a href="/terms" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-semibold underline">
        Terms
      </a>
      <span>and</span>
      <a href="/privacy" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-semibold underline">
        Privacy Policy
      </a>
      <span>.</span>
    </p>
  );
}
