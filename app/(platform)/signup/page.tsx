import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { SignupWizard } from '@/components/signup/SignupWizard';
import { WarmPage } from '@/components/landing/WarmPage';
import { warmCard } from '@/components/landing/Decor';
import { LiveGoogleButton } from '@/components/auth/LiveGoogleButton';

export const metadata = { title: 'Start your shop' };

/** Five-screen sign-up for a new home baker. Live mode needs a login first; the demo saves nothing. */
export default async function SignupPage(props: { searchParams?: Promise<{ shop?: string | string[] }> }) {
  // The landing page's "Claim my link" box sends the shop's name along.
  const shopParam = (await props?.searchParams)?.shop;
  const claimedShop = Array.isArray(shopParam) ? shopParam[0] : shopParam;
  // After logging in, come back with the name still filled in.
  const nextHref = claimedShop ? `/signup?shop=${encodeURIComponent(claimedShop)}` : '/signup';
  let signedIn = false;
  if (isLiveMode()) {
    const { getSessionUser } = await import('@/lib/auth/server');
    signedIn = (await getSessionUser()) !== null;
  }

  return (
    <WarmPage note="ready in about five minutes" title="Start your shop" width="narrow">
      {!isLiveMode() ? (
        <SignupWizard demo claimedShop={claimedShop} />
      ) : !signedIn ? (
        <div className={`space-y-4 ${warmCard}`}>
          <p className="text-[17px] font-bold text-bk-ink">Sign in first so your shop is tied to your account.</p>
          <LiveGoogleButton next={nextHref} />
          <p className="text-[15px] text-bk-cocoa">
            Prefer a one-time code?{' '}
            <Link href={`/login?next=${encodeURIComponent(nextHref)}`} className="font-bold text-bk-ink underline">
              Use email instead
            </Link>
          </p>
        </div>
      ) : (
        <SignupWizard claimedShop={claimedShop} />
      )}
    </WarmPage>
  );
}
