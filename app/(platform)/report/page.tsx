import type { Metadata } from 'next';
import { LandingNav } from '@/components/landing/LandingNav';
import { ReportForm } from '@/components/report/ReportForm';

export const metadata: Metadata = { title: 'Report a problem', robots: { index: false } };

interface ReportPageProps {
  searchParams: Promise<{ from?: string | string[]; shop?: string | string[] }>;
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** "Report a problem" on the main site (also linked from the kitchen). */
export default async function ReportPage({ searchParams }: ReportPageProps) {
  const query = await searchParams;
  const shop = first(query.shop);
  return (
    <>
      <LandingNav />
      <main className="mx-auto flex max-w-xl flex-col gap-6 p-6 pt-10 pb-16 text-ink">
        <div className="space-y-2">
          <h1 className="font-display text-4xl font-extrabold">Report a problem</h1>
          <p className="text-ink/80">Something not working? Tell us in a few words and we&apos;ll fix it.</p>
        </div>
        <ReportForm from={first(query.from)} shop={shop && /^[a-z0-9-]{1,63}$/.test(shop) ? shop : undefined} />
      </main>
    </>
  );
}
