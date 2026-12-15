import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { LiveLogin } from '@/components/auth/LiveLogin';

export const metadata = { title: 'Baker login' };

interface LoginPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

/** Baker login with a one-time code. Demo mode needs no login. */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  return (
    <main className="min-h-screen bg-cream text-ink">
      <div className="mx-auto flex max-w-sm flex-col gap-6 px-6 py-16">
        <h1 className="font-display text-3xl font-semibold">Baker login</h1>
        {isLiveMode() ? (
          <LiveLogin next={typeof next === 'string' ? next : null} />
        ) : (
          <p>
            Login is only needed in live mode.{' '}
            <Link href="/s/candy-demo/kitchen" className="font-semibold underline">Open the demo kitchen</Link>
          </p>
        )}
      </div>
    </main>
  );
}
