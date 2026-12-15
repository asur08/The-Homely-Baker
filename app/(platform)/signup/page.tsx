import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isLiveMode } from '@/lib/repo';
import { SignupWizard } from '@/components/signup/SignupWizard';

export const metadata = { title: 'Start your shop' };

/** Five-screen sign-up. Live mode needs a login first; demo mode explains why it can't run. */
export default async function SignupPage() {
  const live = isLiveMode();
  if (live) {
    const { getSessionUser } = await import('@/lib/auth/server');
    if (!(await getSessionUser())) redirect('/login?next=/signup');
  }
  return (
    <main className="min-h-screen bg-cream text-ink">
      <div className="mx-auto flex max-w-xl flex-col gap-6 px-6 py-12">
        <h1 className="font-display text-3xl font-semibold">Start your shop</h1>
        {live ? (
          <SignupWizard />
        ) : (
          <p>
            Sign-up needs live mode. In this demo you can{' '}
            <Link href="/s/candy-demo/kitchen" className="font-semibold underline">open the demo kitchen</Link>.
          </p>
        )}
      </div>
    </main>
  );
}
