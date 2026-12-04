'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { getOrderRepository } from '@/lib/repo';
import type { ConvertEnquiryOverrides, SaveQuoteInput } from '@/lib/repo/types';
import type { Enquiry, Order, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';
import { EnquiryCard } from '@/components/kitchen/EnquiryCard';
import { KitchenBoardView, type DayFilter } from '@/components/kitchen/KitchenBoardView';
import { KitchenHeader } from '@/components/kitchen/KitchenHeader';
import { ProofKpiStrip } from '@/components/kitchen/ProofKpiStrip';
import { buildDemoEnquiryInput, buildDemoOrderInput } from '@/components/kitchen/kitchen-demo';

interface KitchenShellProps {
  shop: ShopConfig;
  products: Product[];
}

/**
 * Mobile-first 375px kitchen board with live repo subscription, Proof KPIs, and Enquiry quoting.
 */
export function KitchenShell({ shop, products }: KitchenShellProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [takingOrders, setTakingOrders] = useState(true);
  const [tab, setTab] = useState<'board' | 'enquiries'>('board');
  const [dayFilter, setDayFilter] = useState<DayFilter>('all');

  const todayIst = toIstDateString(new Date());
  const tomorrowIst = addDaysToDateString(todayIst, 1);

  const refresh = useCallback(async () => {
    const repo = getOrderRepository();
    const [nextOrders, nextEnquiries, settings] = await Promise.all([
      repo.listOrders(shop.slug),
      repo.listEnquiries(shop.slug),
      repo.getSettings(shop.slug),
    ]);
    setOrders(nextOrders);
    setEnquiries(nextEnquiries);
    setTakingOrders(settings.takingOrders);
  }, [shop.slug]);

  useEffect(() => {
    const repo = getOrderRepository();
    void refresh();
    return repo.subscribe(shop.slug, () => {
      void refresh();
    });
  }, [shop.slug, refresh]);

  const filteredOrders = useMemo(() => {
    if (dayFilter === 'today') return orders.filter((o) => o.fulfilDate === todayIst);
    if (dayFilter === 'tomorrow') return orders.filter((o) => o.fulfilDate === tomorrowIst);
    return orders;
  }, [orders, dayFilter, todayIst, tomorrowIst]);

  const orderById = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);

  const runMutation = useCallback(async <T,>(fn: () => Promise<T>, fallbackMsg = 'Action failed') => {
    try {
      return await fn();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : fallbackMsg, 'accent');
      return null;
    }
  }, []);

  const handleToggleTakingOrders = () =>
    void runMutation(async () => {
      const next = await getOrderRepository().setTakingOrders(shop.slug, !takingOrders);
      setTakingOrders(next.takingOrders);
      pushToast(next.takingOrders ? 'Now taking pre-orders' : 'Storefront orders paused', 'info');
    });

  const handleSimulateOrder = () =>
    void runMutation(async () => {
      const order = await getOrderRepository().createOrder(
        shop.slug,
        buildDemoOrderInput(shop, products, todayIst),
      );
      pushToast(`Simulated order ${order.code}`, 'success');
    }, 'Unable to simulate order');

  const handleSimulateEnquiry = () =>
    void runMutation(async () => {
      const neededDate = addDaysToDateString(todayIst, shop.customLeadDays);
      await getOrderRepository().createEnquiry(
        shop.slug,
        buildDemoEnquiryInput(shop, products, neededDate),
      );
      pushToast('Simulated custom cake enquiry', 'success');
    });

  const handleUpdateStatus = async (orderId: string, status: OrderStatus): Promise<boolean> => {
    const updated = await runMutation(() =>
      getOrderRepository().updateOrderStatus(shop.slug, orderId, status),
    );
    return updated !== null;
  };

  const handleUpdatePayment = async (
    orderId: string,
    paymentStatus: PaymentStatus,
    paidPaise: number,
  ) => {
    await runMutation(() =>
      getOrderRepository().updateOrderPayment(shop.slug, orderId, paymentStatus, paidPaise),
    );
  };

  const handleSaveQuote = (enquiryId: string, quote: SaveQuoteInput) =>
    getOrderRepository().saveQuote(shop.slug, enquiryId, quote);

  const handleConvertEnquiry = (enquiryId: string, overrides?: ConvertEnquiryOverrides) =>
    runMutation(async () => {
      const order = await getOrderRepository().convertEnquiryToOrder(shop.slug, enquiryId, overrides);
      pushToast(`Converted to order ${order.code}`, 'success');
      return order;
    });

  return (
    <div className="min-h-screen bg-cream pb-10">
      <KitchenHeader
        shop={shop}
        takingOrders={takingOrders}
        onToggleTakingOrders={() => void handleToggleTakingOrders()}
      />

      <main className="mx-auto max-w-4xl space-y-4 px-4 pt-4">
        <ProofKpiStrip orders={orders} enquiries={enquiries} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-ink/15 bg-butter/50 p-1">
            <button
              type="button"
              aria-pressed={tab === 'board'}
              onClick={() => setTab('board')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'board' ? 'bg-ink text-cream' : 'text-ink/80'
              }`}
            >
              Board ({orders.length})
            </button>
            <button
              type="button"
              aria-pressed={tab === 'enquiries'}
              onClick={() => setTab('enquiries')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'enquiries' ? 'bg-ink text-cream' : 'text-ink/80'
              }`}
            >
              Enquiries ({enquiries.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSimulateOrder()}
              className="inline-flex items-center gap-1 rounded-full border border-ink/20 bg-cream px-3 py-1.5 text-xs font-semibold text-ink hover:bg-butter"
            >
              <Plus className="h-3.5 w-3.5 text-accent" />
              Simulate order
            </button>
            <button
              type="button"
              onClick={() => void handleSimulateEnquiry()}
              className="inline-flex items-center gap-1 rounded-full border border-ink/20 bg-cream px-3 py-1.5 text-xs font-semibold text-ink hover:bg-butter"
            >
              <Plus className="h-3.5 w-3.5 text-accent" />
              Simulate enquiry
            </button>
          </div>
        </div>

        {tab === 'board' ? (
          <KitchenBoardView
            shop={shop}
            products={products}
            orders={filteredOrders}
            dayFilter={dayFilter}
            onDayFilterChange={setDayFilter}
            onUpdateStatus={handleUpdateStatus}
            onUpdatePayment={handleUpdatePayment}
          />
        ) : enquiries.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-butter/30 p-6 text-center text-xs text-ink/70">
            No custom cake enquiries yet. Submit one on /custom or tap + Simulate enquiry.
          </div>
        ) : (
          <div className="space-y-3">
            {enquiries.map((enquiry) => (
              <EnquiryCard
                key={enquiry.id}
                shop={shop}
                enquiry={enquiry}
                linkedOrder={enquiry.orderId ? orderById.get(enquiry.orderId) : undefined}
                onSaveQuote={handleSaveQuote}
                onConvert={handleConvertEnquiry}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
