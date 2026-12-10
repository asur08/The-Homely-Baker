import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { LiveLogin } from '@/components/auth/LiveLogin';

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export const metadata = { title: 'Baker login' };

/** One-time-code login for bakers. Demo mode needs no login. */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 bg-cream p-6 text-ink">
      <h1 className="font-display text-3xl font-semibold">Baker login</h1>
      {isLiveMode() ? (
        <>
          <p className="text-sm text-ink/75">We&apos;ll send a one-time code to your phone or email.</p>
          <LiveLogin next={next ?? null} />
          <p className="text-sm">
            New here?{' '}
            <Link href="/signup" className="font-semibold underline">
              Start free
            </Link>
          </p>
        </>
      ) : (
        <p>
          Login is only needed in live mode.{' '}
          <Link href="/s/candy-demo/kitchen" className="font-semibold underline">
            Open the demo kitchen
          </Link>
        </p>
      )}
    </main>
  );
}
