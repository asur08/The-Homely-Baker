// Database rows -> dashboard inputs. Pure, so the mapping is tested without a database.
import type { OrderStatus, PaymentStatus } from '@/lib/types';
import type {
  AdminAccountInput,
  AdminRawData,
  AdminShopInput,
  EnquiryState,
  FssaiState,
  ShopPlan,
} from '@/lib/admin-dashboard/types';

export interface DashboardRows {
  shops: { id: string; slug: string; plan: string; active: boolean; created_at: string; name: string | null; listed: string | null; demo?: string | null }[];
  settings: { shop_id: string; taking_orders: boolean }[];
  staff: { shop_id: string; user_id: string; role: string }[];
  /** One row per item on show (active = true). */
  products: { shop_id: string }[];
  fssai: { shop_id: string; status: string; check_source: string | null; review_reason: string | null; auto_attempts: number }[];
  orders: {
    shop_id: string;
    status: string;
    payment_status: string;
    total_paise: number;
    paid_paise: number;
    created_at: string;
    phone: string | null;
  }[];
  enquiries: { status: string; created_at: string }[];
  paymentReports: { state: string; created_at: string }[];
  users: { id: string; email?: string | null; created_at: string; last_sign_in_at?: string | null }[];
  ordersCapped: boolean;
}

const PLANS: readonly ShopPlan[] = ['free', 'baker', 'pro'];
const FSSAI: readonly FssaiState[] = ['pending', 'checking', 'approved', 'rejected'];

export function toAdminRawData(rows: DashboardRows, isAdminEmail: (email: string) => boolean): AdminRawData {
  const taking = new Map(rows.settings.map((s) => [s.shop_id, s.taking_orders]));
  const items = new Map<string, number>();
  for (const p of rows.products) items.set(p.shop_id, (items.get(p.shop_id) ?? 0) + 1);
  const checks = new Map(rows.fssai.map((f) => [f.shop_id, f]));
  const emails = new Map(rows.users.map((u) => [u.id, u.email ?? null]));
  const owners = new Map<string, string | null>();
  for (const s of rows.staff) {
    if (s.role === 'owner' && !owners.has(s.shop_id)) owners.set(s.shop_id, emails.get(s.user_id) ?? null);
  }
  const staffUsers = new Set(rows.staff.map((s) => s.user_id));

  // Sample storefronts made for outreach (lib/baker-demos.ts) are not bakers: leave them out of every count.
  const shops: AdminShopInput[] = rows.shops.filter((s) => s.demo !== 'true').map((s) => {
    const check = checks.get(s.id);
    const status = FSSAI.find((f) => f === check?.status) ?? 'none';
    return {
      id: s.id,
      slug: s.slug,
      name: s.name?.trim() || s.slug,
      plan: PLANS.find((p) => p === s.plan) ?? 'free',
      active: s.active,
      createdAt: s.created_at,
      listed: s.listed !== 'false',
      takingOrders: taking.get(s.id) ?? true,
      ownerEmail: owners.get(s.id) ?? null,
      activeItems: items.get(s.id) ?? 0,
      fssai: status,
      fssaiLookLater: status === 'approved' && check?.check_source === 'auto' && Boolean(check.review_reason),
    };
  });

  const accounts: AdminAccountInput[] = rows.users.map((u) => ({
    createdAt: u.created_at,
    lastSignInAt: u.last_sign_in_at ?? null,
    hasShop: staffUsers.has(u.id),
    isAdmin: Boolean(u.email && isAdminEmail(u.email)),
  }));

  return {
    shops,
    accounts,
    orders: rows.orders.map((o) => ({
      shopId: o.shop_id,
      status: o.status as OrderStatus,
      paymentStatus: o.payment_status as PaymentStatus,
      totalPaise: o.total_paise,
      paidPaise: o.paid_paise,
      createdAt: o.created_at,
      phone: o.phone,
    })),
    enquiries: rows.enquiries.map((e) => ({ status: e.status as EnquiryState, createdAt: e.created_at })),
    paymentReports: rows.paymentReports.map((r) => ({
      state: r.state as AdminRawData['paymentReports'][number]['state'],
      createdAt: r.created_at,
    })),
    fssaiAutoAttempts: rows.fssai.reduce((sum, f) => sum + (f.auto_attempts ?? 0), 0),
    ordersCapped: rows.ordersCapped,
  };
}
