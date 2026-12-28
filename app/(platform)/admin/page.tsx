import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { buildAdminDashboard } from '@/lib/admin-dashboard/build';
import { isLiveMode } from '@/lib/repo';
import { AdminDashboardView } from '@/components/admin/dashboard/AdminDashboardView';

export const metadata: Metadata = { title: 'Admin dashboard', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const EMPTY = {
  shops: [],
  orders: [],
  accounts: [],
  enquiries: [],
  paymentReports: [],
  fssaiAutoAttempts: 0,
  ordersCapped: false,
};

/**
 * The platform admin's dashboard. Live mode: only platform admins (PLATFORM_ADMIN_EMAILS);
 * signed-out visitors go to the login page, everyone else gets a 404, so the page stays unlisted.
 */
export default async function AdminDashboardPage() {
  if (!isLiveMode()) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10">
        <AdminDashboardView data={buildAdminDashboard(EMPTY, new Date())} practice />
      </main>
    );
  }
  const { getPlatformAdmin, isSignedIn } = await import('@/lib/auth/platform-admin');
  const admin = await getPlatformAdmin();
  if (!admin) {
    if (!(await isSignedIn())) redirect('/login?next=/admin');
    notFound();
  }
  const { loadAdminDashboard } = await import('@/lib/server/admin-dashboard-supabase');
  const data = await loadAdminDashboard();
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <AdminDashboardView data={data} practice={false} />
    </main>
  );
}
