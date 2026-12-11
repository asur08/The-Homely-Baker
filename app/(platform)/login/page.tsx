import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { LiveLogin } from '@/components/auth/LiveLogin';
import { LandingNav } from '@/components/landing/LandingNav';
import { DEMO_KITCHEN } from '@/lib/order-links';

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
          <div className="space-y-4 rounded-2xl bg-mint p-5">
            <p className="font-heading text-xl font-extrabold text-sign">In the demo you can go straight in.</p>
            <p className="text-steel">No code needed. The demo kitchen has sample orders to try.</p>
            <Link
              href={DEMO_KITCHEN}
              className="btn-sticker inline-flex min-h-11 items-center rounded-full bg-sienna px-6 font-semibold text-white"
            >
              Open the demo kitchen
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
