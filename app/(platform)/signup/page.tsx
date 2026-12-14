import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { SignupWizard } from '@/components/signup/SignupWizard';
import { WarmPage } from '@/components/landing/WarmPage';
import { warmCard } from '@/components/landing/Decor';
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
    <WarmPage note="ready in about five minutes" title="Start your shop" width="narrow">
      {!isLiveMode() ? (
        <SignupWizard demo />
      ) : !signedIn ? (
        <div className={`space-y-4 ${warmCard}`}>
          <p className="text-[17px] font-bold text-bk-ink">Sign in first so your shop is tied to your account.</p>
          <LiveGoogleButton next="/signup" />
          <p className="text-[15px] text-bk-cocoa">
            Prefer a one-time code?{' '}
            <Link href="/login?next=/signup" className="font-bold text-bk-ink underline">
              Use email or phone instead
            </Link>
          </p>
        </div>
      ) : (
        <SignupWizard />
      )}
    </WarmPage>
  );
}
