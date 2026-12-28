import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { isLiveMode } from '@/lib/repo';
import type { FssaiAdminRow } from '@/lib/fssai';
import { AdminNav } from '@/components/admin/AdminNav';
import { FssaiAdminView } from '@/components/admin/FssaiAdminView';

export const metadata: Metadata = { title: 'FSSAI checks', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Live mode: only platform admins (PLATFORM_ADMIN_EMAILS). Everyone else gets a 404. */
async function loadLiveRows(): Promise<{ rows: FssaiAdminRow[]; autoCheckProblem: string | null }> {
  const { getPlatformAdmin, isSignedIn } = await import('@/lib/auth/platform-admin');
  const admin = await getPlatformAdmin();
  if (!admin) {
    if (!(await isSignedIn())) redirect('/login?next=/admin/fssai');
    notFound();
  }
  const { createFssaiAdminDeps } = await import('@/lib/server/fssai-supabase');
  const { verifierSetupProblem } = await import('@/lib/server/fssai-verifiers');
  const rows = await createFssaiAdminDeps().listChecks();
  // The storage path never goes to the browser; the certificate opens through a 60-second link.
  return { rows: rows.map(({ certificatePath: _path, ...row }) => row), autoCheckProblem: verifierSetupProblem() };
}

/** The platform team's screen for checking bakers' FSSAI numbers by hand on FoSCoS. */
export default async function FssaiAdminPage() {
  const live = isLiveMode() ? await loadLiveRows() : null;
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      {live && <AdminNav current="fssai" />}
      {live?.autoCheckProblem && (
        <div role="alert" className="rounded-2xl border-2 border-red-700 bg-red-50 p-4 text-red-900" data-testid="auto-check-off">
          <p className="font-bold">Automatic FSSAI checking is OFF</p>
          <p className="mt-1 text-sm">
            Every number a baker sends waits for you here. {live.autoCheckProblem} Fix it in Vercel (Settings → Environment
            Variables), then redeploy. Numbers that came in meanwhile are then checked on their own.
          </p>
        </div>
      )}
      <FssaiAdminView initialRows={live?.rows ?? null} />
    </main>
  );
}
