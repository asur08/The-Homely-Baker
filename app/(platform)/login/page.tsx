import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { LiveLogin } from '@/components/auth/LiveLogin';
import { LandingNav } from '@/components/landing/LandingNav';

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export const metadata = { title: 'Log in' };

/** One-time-code login for bakers. Demo mode needs no login. */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  return (
    <>
      <LandingNav />
      <main className="mx-auto flex max-w-sm flex-col gap-6 p-6 pt-10 pb-16 text-ink">
        <h1 className="font-display text-4xl font-extrabold">Log in</h1>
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
    </>
  );
}
