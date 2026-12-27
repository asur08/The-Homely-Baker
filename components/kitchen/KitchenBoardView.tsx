'use client';

import type { Order, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { OrderCard } from '@/components/kitchen/OrderCard';
import { useState } from 'react';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { KitchenEmpty } from '@/components/kitchen/KitchenDecor';
import { countPaymentsToCheck } from '@/components/kitchen/PaymentReportCheck';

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
  // Orders made after the board opened drop in and ring; the ones already there just show.
  const [openedAt] = useState(() => Date.now());
  const toCheck = countPaymentsToCheck(orders);
  return (
    <div className="space-y-4">
      <SegmentedTabs
        ariaLabel="Filter orders by fulfilment day"
        options={FILTER_OPTIONS}
        value={dayFilter}
        onChange={onDayFilterChange}
        className="k-seg rounded-full border-0 bg-white p-1.5 shadow-[0_10px_24px_-18px_rgba(59,34,24,0.6)]"
      />

      {toCheck > 0 && (
        <p
          data-testid="payments-to-check"
          role="status"
          className="rounded-full border border-[#E8C35A] bg-[#FFF6D6] px-4 py-2 text-sm font-bold text-ink"
        >
          {toCheck === 1 ? '1 payment to check' : `${toCheck} payments to check`} in your bank app
        </p>
      )}

      {orders.length === 0 ? (
        <KitchenEmpty art="cupcake">
          No orders for this view yet.
          {process.env.NEXT_PUBLIC_DATA_MODE === 'live'
            ? ' New orders from your shop page show up here.'
            : ' Place an order on the storefront or tap + Simulate order.'}
        </KitchenEmpty>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              shop={shop}
              products={products}
              order={order}
              onUpdateStatus={onUpdateStatus}
              onUpdatePayment={onUpdatePayment}
              fresh={Date.parse(order.createdAt) > openedAt}
            />
          ))}
        </div>
      )}
    </div>
  );
}
