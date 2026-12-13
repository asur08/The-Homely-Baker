import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { SignupWizard } from '@/components/signup/SignupWizard';
import { LandingNav } from '@/components/landing/LandingNav';
import { LiveGoogleButton } from '@/components/auth/LiveGoogleButton';

export const metadata = { title: 'Start your shop' };

/** Five-screen sign-up for a new home baker. Live mode needs a login first; the demo saves nothing. */
export default async function SignupPage() {
  let signedIn = false;
  if (isLiveMode()) {
    const { getSessionUser } = await import('@/lib/auth/server');
    signedIn = (await getSessionUser()) !== null;
  }

  return (
    <>
      <LandingNav />
      <main className="mx-auto flex max-w-lg flex-col gap-6 p-6 pb-16 text-ink">
        <h1 className="font-display text-4xl font-extrabold">Start your shop</h1>
        {!isLiveMode() ? (
          <SignupWizard demo />
        ) : !signedIn ? (
          <div className="space-y-4 rounded-2xl border border-sign/15 bg-white p-6">
            <p className="text-base font-medium text-sign">Sign in first so your shop is tied to your account.</p>
            <LiveGoogleButton next="/signup" />
            <p className="text-sm text-steel">
              Prefer a one-time code?{' '}
              <Link href="/login?next=/signup" className="font-semibold text-sign underline underline-offset-2">
                Use email or phone instead
              </Link>
            </p>
          </div>
        ) : (
          <SignupWizard />
        )}
      </main>
    </>
  );
}
