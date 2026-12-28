// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { buildAdminDashboard } from '@/lib/admin-dashboard/build';
import { toAdminRawData, type DashboardRows } from '@/lib/admin-dashboard/rows';
import { AdminDashboardView } from '@/components/admin/dashboard/AdminDashboardView';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  refresh.mockReset();
});

const NOW = new Date('2026-12-28T06:30:00.000Z');

const rows: DashboardRows = {
  shops: [
    { id: 's1', slug: 'asha-bakes', plan: 'free', active: true, created_at: '2026-12-16T10:00:00Z', name: 'Asha Bakes', listed: null },
    { id: 's2', slug: 'meera-cakes', plan: 'pro', active: true, created_at: '2026-12-27T10:00:00Z', name: 'Meera Cakes', listed: 'false', hidden_by_admin: true },
  ],
  settings: [{ shop_id: 's2', taking_orders: false }],
  staff: [
    { shop_id: 's1', user_id: 'u1', role: 'owner' },
    { shop_id: 's2', user_id: 'u2', role: 'owner' },
  ],
  products: [{ shop_id: 's1' }, { shop_id: 's1' }],
  fssai: [
    { shop_id: 's1', status: 'approved', check_source: 'auto', review_reason: 'Only the shop name matched', auto_attempts: 1 },
    { shop_id: 's2', status: 'pending', check_source: null, review_reason: null, auto_attempts: 2 },
  ],
  orders: [
    { shop_id: 's1', status: 'handed', payment_status: 'paid', total_paise: 120000, paid_paise: 120000, created_at: '2026-12-26T10:00:00Z', phone: '+91 98765 43210' },
    { shop_id: 's1', status: 'new', payment_status: 'unpaid', total_paise: 80000, paid_paise: 0, created_at: '2026-12-25T10:00:00Z', phone: '9876543210' },
  ],
  enquiries: [],
  paymentReports: [],
  users: [
    { id: 'u1', email: 'asha@example.com', created_at: '2026-12-16T10:00:00Z', last_sign_in_at: '2026-12-27T10:00:00Z' },
    { id: 'u2', email: 'meera@example.com', created_at: '2026-12-27T10:00:00Z', last_sign_in_at: null },
    { id: 'u3', email: 'admin@example.com', created_at: '2026-12-01T10:00:00Z', last_sign_in_at: null },
  ],
  ordersCapped: false,
};

const data = () => buildAdminDashboard(toAdminRawData(rows, (e) => e === 'admin@example.com'), NOW);

describe('admin dashboard rows', () => {
  it('maps owners, items, FSSAI state and listing from the database rows', () => {
    const raw = toAdminRawData(rows, (e) => e === 'admin@example.com');
    expect(raw.shops[0]).toMatchObject({ ownerEmail: 'asha@example.com', activeItems: 2, fssai: 'approved', fssaiLookLater: true, listed: true, takingOrders: true });
    expect(raw.shops[1]).toMatchObject({ plan: 'pro', listed: false, takingOrders: false, fssai: 'pending', fssaiLookLater: false });
    expect(raw.shops.map((s) => s.hiddenByAdmin)).toEqual([false, true]);
    expect(raw.accounts.filter((a) => a.isAdmin)).toHaveLength(1);
    expect(raw.accounts.find((a) => !a.hasShop)?.isAdmin).toBe(true);
    expect(raw.fssaiAutoAttempts).toBe(3);
  });

  it('falls back to the slug when a shop has no name, and to "none" for unknown FSSAI states', () => {
    const raw = toAdminRawData({ ...rows, shops: [{ ...rows.shops[0], name: '  ' }], fssai: [] }, () => false);
    expect(raw.shops[0]).toMatchObject({ name: 'asha-bakes', fssai: 'none' });
  });
});

describe('admin dashboard page', () => {
  it('shows the headline numbers, what needs the admin, and both baker tables', () => {
    render(<AdminDashboardView data={data()} practice={false} />);
    expect(screen.getByRole('heading', { name: 'Admin dashboard' })).toBeTruthy();
    expect(within(screen.getByTestId('tile-bakers')).getByText('2')).toBeTruthy();
    expect(within(screen.getByTestId('tile-paid')).getByText('1')).toBeTruthy();
    expect(within(screen.getByTestId('tile-customers')).getByText('1')).toBeTruthy();
    expect(within(screen.getByTestId('tile-accounts')).getByText('2')).toBeTruthy();

    const needs = screen.getByTestId('admin-needs-you');
    expect(within(needs).getByRole('link', { name: /FSSAI numbers wait for your check/ }).getAttribute('href')).toBe('/admin/fssai');
    expect(within(needs).getByText(/orders still not confirmed/)).toBeTruthy();
    expect(within(needs).getByText(/shops that paused/)).toBeTruthy();

    const top = screen.getByTestId('admin-top-bakers');
    expect(within(top).getByRole('link', { name: 'Asha Bakes' }).getAttribute('href')).toBe('/s/asha-bakes');
    expect(within(top).queryByText('Meera Cakes')).toBeNull();

    const all = screen.getByTestId('admin-all-bakers');
    expect(within(all).getAllByRole('row')).toHaveLength(3);
    expect(within(all).getByText('meera@example.com')).toBeTruthy();
    expect(within(all).getByText('Checked (look later)')).toBeTruthy();
  });

  it('never prints customer phone numbers', () => {
    const { container } = render(<AdminDashboardView data={data()} practice={false} />);
    expect(container.textContent).not.toMatch(/98765/);
  });

  it('links between the admin pages', () => {
    render(<AdminDashboardView data={data()} practice={false} />);
    const nav = screen.getByRole('navigation', { name: 'Admin pages' });
    expect(within(nav).getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current')).toBe('page');
    expect(within(nav).getByRole('link', { name: 'FSSAI checks' }).getAttribute('href')).toBe('/admin/fssai');
  });

  it('says plainly when nothing needs the admin and there are no orders', () => {
    render(<AdminDashboardView data={buildAdminDashboard(toAdminRawData({ ...rows, orders: [], fssai: [], settings: [], shops: [] }, () => false), NOW)} practice />);
    expect(screen.getByText('Nothing needs you right now.')).toBeTruthy();
    expect(screen.getByText('No orders yet, so there is no ranking.')).toBeTruthy();
    expect(screen.getByText(/Practice mode/)).toBeTruthy();
  });

  it('lets the admin hide a shop from Find a baker, or show it again', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<AdminDashboardView data={data()} practice={false} />);
    const all = screen.getByTestId('admin-all-bakers');
    expect(within(all).getByRole('button', { name: 'Show Meera Cakes in Find a baker' }).textContent).toBe('Show again');

    fireEvent.click(within(all).getByRole('button', { name: 'Hide Asha Bakes from Find a baker' }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/shops/s1/directory', expect.objectContaining({ method: 'POST', body: '{"hidden":true}' }));
  });

  it('says plainly when a hide does not save', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));
    render(<AdminDashboardView data={data()} practice={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Hide Asha Bakes from Find a baker' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Could not save. Please try again.');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('switches the hide buttons off in practice mode', () => {
    render(<AdminDashboardView data={data()} practice />);
    expect((screen.getByRole('button', { name: 'Hide Asha Bakes from Find a baker' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
