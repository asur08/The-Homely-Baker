import Link from 'next/link';
import { isLiveMode } from '@/lib/repo';
import { LiveLogin } from '@/components/auth/LiveLogin';
import { WarmPage } from '@/components/landing/WarmPage';
import { warmCard } from '@/components/landing/Decor';
import { DEMO_KITCHEN } from '@/lib/order-links';
import { AuthTabs } from '@/components/auth/AuthTabs';
import { ShopParade } from '@/components/auth/ShopParade';

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export const metadata = { title: 'Log in' };

/** Baker login: Google OAuth or one-time code. Demo mode needs no login. */
export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams;
  const initialError = error === 'oauth' ? "Google sign-in didn't finish. Try again or use a one-time code." : null;
  const live = isLiveMode();
  return (
    <WarmPage
      note="welcome back"
      title="Log in"
      width="wide"
      intro={live ? <p>Continue with Google in one tap, or get a one-time code by email.</p> : undefined}
      aside={<AuthTabs active="login" />}
    >
      <div className="lg:grid lg:grid-cols-[minmax(0,500px)_380px] lg:items-center lg:justify-center lg:gap-20">
        {live ? (
          <div className={`space-y-5 ${warmCard}`}>
            <LiveLogin next={next ?? null} initialError={initialError} />
            <p className="text-[15px] text-bk-cocoa">
              New here?{' '}
              <Link href="/signup" className="font-bold underline">
                Start free
              </Link>
            </p>
          </div>
        ) : (
          <div className="space-y-4 rounded-[32px] bg-bk-mint p-6 sm:p-8">
            <p className="bk-soft font-bake text-2xl font-bold text-bk-ink">In the demo you can go straight in.</p>
            <p className="text-bk-pine">No code needed. The demo kitchen has sample orders to try.</p>
            <Link href={DEMO_KITCHEN} className="btn-main">
              Open the demo kitchen
            </Link>
          </div>
        )}
        <ShopParade />
      </div>
    </WarmPage>
  );
}
