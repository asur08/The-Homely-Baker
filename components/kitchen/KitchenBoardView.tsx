'use client';

import type { Order, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { OrderCard } from '@/components/kitchen/OrderCard';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';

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

const FILTER_OPTIONS: { id: DayFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
];

/**
 * Order board tab with sliding segmented All / Today / Tomorrow filter and OrderCard ledger.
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
    <div className="space-y-4">
      <SegmentedTabs
        ariaLabel="Filter orders by fulfilment day"
        options={FILTER_OPTIONS}
        value={dayFilter}
        onChange={onDayFilterChange}
      />

      {orders.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-butter/30 p-7 text-center text-sm text-ink/75">
          No orders for this view yet.
          {process.env.NEXT_PUBLIC_DATA_MODE === 'live'
            ? ' New orders from your shop page show up here.'
            : ' Place an order on the storefront or tap + Simulate order.'}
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
