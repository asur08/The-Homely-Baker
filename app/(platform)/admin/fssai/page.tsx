import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { isLiveMode } from '@/lib/repo';
import type { FssaiAdminRow } from '@/lib/fssai';
import { AdminNav } from '@/components/admin/AdminNav';
import { FssaiAdminView } from '@/components/admin/FssaiAdminView';

export const metadata: Metadata = { title: 'FSSAI checks', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Live mode: only platform admins (PLATFORM_ADMIN_EMAILS). Everyone else gets a 404. */
async function loadLiveRows(): Promise<FssaiAdminRow[]> {
  const { getPlatformAdmin, isSignedIn } = await import('@/lib/auth/platform-admin');
  const admin = await getPlatformAdmin();
  if (!admin) {
    if (!(await isSignedIn())) redirect('/login?next=/admin/fssai');
    notFound();
  }
  const { createFssaiAdminDeps } = await import('@/lib/server/fssai-supabase');
  const rows = await createFssaiAdminDeps().listChecks();
  // The storage path never goes to the browser; the certificate opens through a 60-second link.
  return rows.map(({ certificatePath: _path, ...row }) => row);
}

/** The platform team's screen for checking bakers' FSSAI numbers by hand on FoSCoS. */
export default async function FssaiAdminPage() {
  const rows = isLiveMode() ? await loadLiveRows() : null;
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      {rows !== null && <AdminNav current="fssai" />}
      <FssaiAdminView initialRows={rows} />
    </main>
  );
}
