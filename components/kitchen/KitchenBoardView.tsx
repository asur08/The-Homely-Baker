'use client';

import type { Order, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { OrderCard } from '@/components/kitchen/OrderCard';

export type DayFilter = 'all' | 'today' | 'tomorrow';

interface KitchenBoardViewProps {
  shop: ShopConfig;
  products: Product[];
  orders: Order[];
  dayFilter: DayFilter;
  onDayFilterChange: (filter: DayFilter) => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<boolean | void>;
  onUpdatePayment: (orderId: string, paymentStatus: PaymentStatus, paidPaise: number) => Promise<void>;
}

const FILTER_PILLS: { id: DayFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
];

/**
 * Order board tab with Today / Tomorrow / All IST day filter pills and OrderCard list.
 */
export function KitchenBoardView({
  shop,
  products,
  orders,
  dayFilter,
  onDayFilterChange,
  onUpdateStatus,
  onUpdatePayment,
}: KitchenBoardViewProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {FILTER_PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            aria-pressed={dayFilter === pill.id}
            onClick={() => onDayFilterChange(pill.id)}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
              dayFilter === pill.id
                ? 'border-ink bg-primary text-ink'
                : 'border-ink/15 bg-cream text-ink/75 hover:bg-butter'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-butter/30 p-6 text-center text-sm text-ink/70">
          No orders for this view yet.{process.env.NEXT_PUBLIC_DATA_MODE === 'live' ? ' New orders from your shop page show up here.' : ' Place an order on the storefront or tap + Simulate order.'}
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              shop={shop}
              products={products}
              order={order}
              onUpdateStatus={onUpdateStatus}
              onUpdatePayment={onUpdatePayment}
            />
          ))}
        </div>
      )}
    </div>
  );
}
