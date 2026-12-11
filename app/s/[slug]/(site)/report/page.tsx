import type { Metadata } from 'next';
import { ReportForm } from '@/components/report/ReportForm';

export const metadata: Metadata = { title: 'Report a problem', robots: { index: false } };

interface ShopReportPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}

/** "Report a problem" inside a shop, in the shop's own look (the layout checks the shop exists). */
export default async function ShopReportPage({ params, searchParams }: ShopReportPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const from = Array.isArray(query.from) ? query.from[0] : query.from;
  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Report a problem</h1>
        <p className="text-ink/80">Something on this page not working? Tell us in a few words and we&apos;ll fix it.</p>
      </div>
      <ReportForm from={from} shop={slug} />
    </div>
  );
}
