import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ live: true, admin: null as null | { id: string; email: string }, signedIn: false, loads: 0 }));

vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
  notFound: () => {
    throw new Error('not-found');
  },
}));
vi.mock('@/lib/repo', () => ({ isLiveMode: () => state.live }));
vi.mock('@/lib/auth/platform-admin', () => ({
  getPlatformAdmin: async () => state.admin,
  isSignedIn: async () => state.signedIn,
}));
vi.mock('@/lib/server/admin-dashboard-supabase', async () => {
  const { buildAdminDashboard } = await import('@/lib/admin-dashboard/build');
  return {
    loadAdminDashboard: async () => {
      state.loads += 1;
      return buildAdminDashboard(
        { shops: [], orders: [], accounts: [], enquiries: [], paymentReports: [], fssaiAutoAttempts: 0, ordersCapped: false },
        new Date(),
      );
    },
  };
});

import AdminDashboardPage from '@/app/(platform)/admin/page';

beforeEach(() => {
  Object.assign(state, { live: true, admin: null, signedIn: false, loads: 0 });
});

describe('admin dashboard access', () => {
  it('sends a signed-out visitor to the login page, then back to /admin', async () => {
    await expect(AdminDashboardPage()).rejects.toThrow('redirect:/login?next=/admin');
    expect(state.loads).toBe(0);
  });

  it('shows a 404 to a signed-in person who is not a platform admin, and reads nothing', async () => {
    state.signedIn = true;
    await expect(AdminDashboardPage()).rejects.toThrow('not-found');
    expect(state.loads).toBe(0);
  });

  it('reads the numbers only for a platform admin', async () => {
    state.signedIn = true;
    state.admin = { id: 'u1', email: 'admin@example.com' };
    await expect(AdminDashboardPage()).resolves.toBeTruthy();
    expect(state.loads).toBe(1);
  });
});
