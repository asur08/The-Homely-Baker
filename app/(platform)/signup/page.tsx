import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { SignupWizard } from '@/components/signup/SignupWizard';
import { WarmPage } from '@/components/landing/WarmPage';
import { AuthTabs } from '@/components/auth/AuthTabs';
import { LiveLogin } from '@/components/auth/LiveLogin';

export const metadata = { title: 'Start your shop' };

/**
 * Six-screen sign-up for a new home baker, with the shop building itself beside it. Bakers build
 * first and sign in at the end ("Save my shop"); the demo saves nothing.
 */
export default async function SignupPage(props: { searchParams?: Promise<{ shop?: string | string[] }> }) {
  // The landing page's "Claim my link" box sends the shop's name along.
  const shopParam = (await props?.searchParams)?.shop;
  const claimedShop = Array.isArray(shopParam) ? shopParam[0] : shopParam;
  let signedIn = false;
  if (isLiveMode()) {
    const { getSessionUser } = await import('@/lib/auth/server');
    signedIn = (await getSessionUser()) !== null;
  }
  // Signing in brings the baker back here, where their answers are waiting.
  const saveSlot =
    isLiveMode() && !signedIn ? (
      <div className="space-y-3">
        <LiveLogin next="/signup?saved=1" />
        <p className="text-[14px] text-bk-pine">
          Already have a shop?{' '}
          <Link href="/login" className="font-bold underline">
            Log in
          </Link>
        </p>
      </div>
    ) : undefined;

  return (
    <WarmPage
      note="ready in about five minutes"
      title="Start your shop"
      width="wide"
      aside={<AuthTabs active="signup" />}
    >
      <SignupWizard demo={!isLiveMode()} claimedShop={claimedShop} saveSlot={saveSlot} />
    </WarmPage>
  );
}
