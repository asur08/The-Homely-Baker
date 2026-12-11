import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { SignupWizard } from '@/components/signup/SignupWizard';
import { LandingNav } from '@/components/landing/LandingNav';

export const metadata = { title: 'Start your shop' };

/** Five-screen sign-up for a new home baker. Live mode needs a login first. */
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
          <p>
            Sign-up needs live mode.{' '}
            <Link href="/s/candy-demo/kitchen" className="font-semibold underline">
              Open the demo kitchen
            </Link>
          </p>
        ) : !signedIn ? (
          <p>
            First, confirm your phone number.{' '}
            <Link href="/login?next=/signup" className="font-semibold underline">
              Get a login code
            </Link>
          </p>
        ) : (
          <SignupWizard />
        )}
      </main>
    </>
  );
}
