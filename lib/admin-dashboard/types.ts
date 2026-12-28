// The admin dashboard's data: what the loader reads (inputs) and what the page shows (outputs).
// Personal data stays on the server: customer phone numbers only ever become counts here.
import type { OrderStatus, PaymentStatus } from '@/lib/types';

export type ShopPlan = 'free' | 'baker' | 'pro';
export type FssaiState = 'none' | 'pending' | 'checking' | 'approved' | 'rejected';
export type EnquiryState = 'new' | 'quoted' | 'won' | 'lost';

export interface AdminShopInput {
  id: string;
  slug: string;
  name: string;
  plan: ShopPlan;
  /** False when the shop was switched off. */
  active: boolean;
  createdAt: string;
  /** The baker's own "show my shop in Find a baker" switch. */
  listed: boolean;
  /** The admin hid this shop from "Find a baker" (whatever the baker's switch says). */
  hiddenByAdmin: boolean;
  takingOrders: boolean;
  ownerEmail: string | null;
  /** Items on show on the menu. */
  activeItems: number;
  fssai: FssaiState;
  /** Approved automatically, but only the shop name matched: worth a look. */
  fssaiLookLater: boolean;
}

export interface AdminOrderInput {
  shopId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalPaise: number;
  paidPaise: number;
  createdAt: string;
  /** The customer's WhatsApp number, used only to count distinct customers. */
  phone: string | null;
}

export interface AdminAccountInput {
  createdAt: string;
  lastSignInAt: string | null;
  /** Owner or staff of at least one shop. */
  hasShop: boolean;
  /** Listed in PLATFORM_ADMIN_EMAILS (left out of the account numbers unless they run a shop). */
  isAdmin: boolean;
}

export interface AdminRawData {
  shops: AdminShopInput[];
  orders: AdminOrderInput[];
  accounts: AdminAccountInput[];
  enquiries: { status: EnquiryState; createdAt: string }[];
  paymentReports: { state: 'waiting' | 'found' | 'not_found' | 'replaced'; createdAt: string }[];
  /** Automatic FSSAI checks sent to the check service, all time. */
  fssaiAutoAttempts: number;
  /** True when there were more orders than the loader reads (numbers then cover the newest only). */
  ordersCapped: boolean;
}

export interface AdminBakerRow {
  /** Database id, for the admin's hide / show button. */
  id: string;
  slug: string;
  name: string;
  ownerEmail: string | null;
  plan: ShopPlan;
  createdAt: string;
  active: boolean;
  listed: boolean;
  hiddenByAdmin: boolean;
  takingOrders: boolean;
  activeItems: number;
  fssai: FssaiState;
  fssaiLookLater: boolean;
  ordersAll: number;
  orders30d: number;
  value30dPaise: number;
  valueAllPaise: number;
  lastOrderAt: string | null;
}

export interface AdminWeek {
  /** IST Monday the week starts on, YYYY-MM-DD. */
  weekStart: string;
  newBakers: number;
  orders: number;
  valuePaise: number;
}

export interface AdminDashboard {
  generatedAt: string;
  ordersCapped: boolean;
  attention: {
    fssaiWaiting: number;
    fssaiLookLater: number;
    paymentReportsOld: number;
    paymentReportsOpen: number;
    ordersStuckNew: number;
    bakersNoItems: number;
    bakersPaused: number;
  };
  headline: {
    bakers: number;
    bakersNew7d: number;
    bakersNew30d: number;
    paidBakers: number;
    freeBakers: number;
    orders: number;
    orders7d: number;
    orders30d: number;
    value30dPaise: number;
    valueAllPaise: number;
    customers: number;
    repeatCustomers: number;
    accounts: number;
    accountsActive7d: number;
    accountsWithoutShop: number;
  };
  plans: Record<ShopPlan, number>;
  funnel: { label: string; count: number }[];
  weeks: AdminWeek[];
  orders30d: {
    byStatus: Record<OrderStatus, number>;
    byPayment: Record<PaymentStatus, number>;
    cancelled: number;
    receivedPaise: number;
    averagePaise: number;
  };
  enquiries: { total: number; byStatus: Record<EnquiryState, number>; winRatePercent: number | null };
  fssai: Record<FssaiState, number> & { lookLater: number; autoAttempts: number };
  topBakers: AdminBakerRow[];
  bakers: AdminBakerRow[];
}
