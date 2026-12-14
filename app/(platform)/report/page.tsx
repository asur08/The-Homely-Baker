import type { Metadata } from 'next';
import { WarmPage } from '@/components/landing/WarmPage';
import { ReportForm } from '@/components/report/ReportForm';

export const metadata: Metadata = { title: 'Report a problem', robots: { index: false } };

interface ReportPageProps {
  searchParams: Promise<{ from?: string | string[] }>;
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** "Report a problem" on the main site (also linked from the kitchen). */
export default async function ReportPage({ searchParams }: ReportPageProps) {
  const from = first((await searchParams).from);
  // "?shop=" is taken by the middleware's old shop redirect, so the shop comes from the page path.
  const shop = from ? /^\/s\/([a-z0-9-]{1,63})(?:\/|$)/.exec(from)?.[1] : undefined;
  return (
    <WarmPage
      note="something not working?"
      title="Report a problem"
      band="butter"
      width="medium"
      intro={<p>Tell us in a few words and we&apos;ll fix it.</p>}
    >
      <ReportForm from={from} shop={shop} />
    </WarmPage>
  );
}
