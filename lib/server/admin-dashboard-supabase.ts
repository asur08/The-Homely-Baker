// Server only: reads everything the admin dashboard needs with the service-role key.
// Callers must check getPlatformAdmin() first. Phone numbers never leave this server:
// buildAdminDashboard turns them into counts.
import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { buildAdminDashboard } from '@/lib/admin-dashboard/build';
import { toAdminRawData, type DashboardRows } from '@/lib/admin-dashboard/rows';
import type { AdminDashboard } from '@/lib/admin-dashboard/types';
import { isPlatformAdminEmail } from '@/lib/fssai';
import { fail } from '@/lib/server/fssai-rows';
import { adminClient } from '@/lib/server/supabase-admin';

const PAGE = 1000;
/** Orders read at most (newest first). Past this, move the sums into a database function. */
export const ORDER_CAP = 20_000;

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** Reads a table page by page (PostgREST returns at most 1000 rows a call). */
async function readAll<T>(what: string, page: (from: number, to: number) => Page<T>, cap = 100_000) {
  const rows: T[] = [];
  for (let from = 0; from < cap; from += PAGE) {
    const { data, error } = await page(from, Math.min(from + PAGE, cap) - 1);
    if (error) fail(what, error);
    rows.push(...(data ?? []));
    if ((data ?? []).length < PAGE) return { rows, capped: false };
  }
  return { rows, capped: true };
}

async function readUsers(db: SupabaseClient): Promise<DashboardRows['users']> {
  const users: DashboardRows['users'] = [];
  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: PAGE });
    if (error) fail('listUsers', error);
    users.push(...data.users);
    if (data.users.length < PAGE) break;
  }
  return users;
}

export async function loadAdminDashboard(now = new Date()): Promise<AdminDashboard> {
  const { db } = adminClient();
  const [shops, settings, staff, products, fssai, orders, enquiries, paymentReports, users] = await Promise.all([
    readAll<DashboardRows['shops'][number]>('adminShops', (a, b) =>
      db
        .from('shops')
        .select('id, slug, plan, active, created_at, name:config->>name, listed:config->>listedInDirectory, demo:config->>demo')
        .order('created_at')
        .range(a, b),
    ),
    readAll<DashboardRows['settings'][number]>('adminSettings', (a, b) =>
      db.from('shop_settings').select('shop_id, taking_orders').order('shop_id').range(a, b),
    ),
    readAll<DashboardRows['staff'][number]>('adminStaff', (a, b) =>
      db.from('staff').select('shop_id, user_id, role').order('created_at').range(a, b),
    ),
    readAll<DashboardRows['products'][number]>('adminProducts', (a, b) =>
      db.from('products').select('shop_id').eq('active', true).order('id').range(a, b),
    ),
    readAll<DashboardRows['fssai'][number]>('adminFssai', (a, b) =>
      db
        .from('fssai_checks')
        .select('shop_id, status, check_source, review_reason, auto_attempts')
        .order('shop_id')
        .range(a, b),
    ),
    readAll<DashboardRows['orders'][number]>(
      'adminOrders',
      (a, b) =>
        db
          .from('orders')
          .select('shop_id, status, payment_status, total_paise, paid_paise, created_at, phone:details->>whatsapp')
          .order('created_at', { ascending: false })
          .order('id')
          .range(a, b),
      ORDER_CAP,
    ),
    readAll<DashboardRows['enquiries'][number]>('adminEnquiries', (a, b) =>
      db.from('enquiries').select('status, created_at').order('id').range(a, b),
    ),
    readAll<DashboardRows['paymentReports'][number]>('adminPaymentReports', (a, b) =>
      db.from('payment_reports').select('state, created_at').order('id').range(a, b),
    ),
    readUsers(db),
  ]);

  const rows: DashboardRows = {
    shops: shops.rows,
    settings: settings.rows,
    staff: staff.rows,
    products: products.rows,
    fssai: fssai.rows,
    orders: orders.rows,
    enquiries: enquiries.rows,
    paymentReports: paymentReports.rows,
    users,
    ordersCapped: orders.capped,
  };
  return buildAdminDashboard(toAdminRawData(rows, (email) => isPlatformAdminEmail(email)), now);
}
