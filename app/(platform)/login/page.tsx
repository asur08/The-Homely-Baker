import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { LiveLogin } from '@/components/auth/LiveLogin';
import { LandingNav } from '@/components/landing/LandingNav';
import { DEMO_KITCHEN } from '@/lib/order-links';

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export const metadata = { title: 'Log in' };

/** Baker login: Google OAuth or one-time code. Demo mode needs no login. */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams;
  const initialError = error === 'oauth' ? "Google sign-in didn't finish. Try again or use a one-time code." : null;
  return (
    <>
      <LandingNav />
      <main className="mx-auto flex max-w-sm flex-col gap-6 p-6 pt-10 pb-16 text-ink">
        <h1 className="font-display text-4xl font-extrabold">Log in</h1>
        {isLiveMode() ? (
          <>
            <p className="text-sm text-steel">Continue with Google in one tap, or get a one-time code on your email or phone.</p>
            <LiveLogin next={next ?? null} initialError={initialError} />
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
            <p className="text-sign">No code needed. The demo kitchen has sample orders to try.</p>
            <Link
              href={DEMO_KITCHEN}
              className="btn-main"
            >
              Open the demo kitchen
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
