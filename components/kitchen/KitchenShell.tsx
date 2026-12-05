'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ClipboardList, LayoutGrid, MessageSquareMore, Plus } from 'lucide-react';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { getOrderRepository } from '@/lib/repo';
import type { ConvertEnquiryOverrides, SaveQuoteInput } from '@/lib/repo/types';
import type { Enquiry, Order, OrderStatus, PaymentStatus, Product, ShopConfig } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';
import { EnquiryCard } from '@/components/kitchen/EnquiryCard';
import { KitchenBoardView, type DayFilter } from '@/components/kitchen/KitchenBoardView';
import { KitchenHeader } from '@/components/kitchen/KitchenHeader';
import { PrepListView } from '@/components/kitchen/PrepListView';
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
  const [tab, setTab] = useState<'board' | 'enquiries' | 'prep'>('board');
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
    <div className="min-h-screen bg-cream pb-10 lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-ink p-5 text-cream lg:flex print:hidden">
        <div className="space-y-6">
          <div>
            <p className="font-display text-xl font-bold text-cream">{shop.name}</p>
            <p className="text-xs text-cream/65">Kitchen</p>
          </div>

          <nav aria-label="Kitchen views" role="menu" className="space-y-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => setTab('board')}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                tab === 'board' ? 'bg-primary text-ink' : 'text-cream/85 hover:bg-cream/10'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <LayoutGrid className="h-4 w-4" />
                Board
              </span>
              <span>{orders.length}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setTab('enquiries')}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                tab === 'enquiries' ? 'bg-primary text-ink' : 'text-cream/85 hover:bg-cream/10'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <MessageSquareMore className="h-4 w-4" />
                Enquiries
              </span>
              <span>{enquiries.length}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setTab('prep')}
              className={`flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                tab === 'prep' ? 'bg-primary text-ink' : 'text-cream/85 hover:bg-cream/10'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              <span>Bake list</span>
            </button>
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-cream/15 pt-4">
          <button
            type="button"
            onClick={() => void handleToggleTakingOrders()}
            className="flex w-full items-center justify-between rounded-xl bg-cream/10 px-3.5 py-2.5 text-xs font-semibold text-cream hover:bg-cream/15"
          >
            <span className="inline-flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${takingOrders ? 'bg-success' : 'bg-accent'}`}
              />
              {takingOrders ? 'Taking orders' : 'Paused'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => void handleSimulateOrder()}
            className="w-full rounded-full bg-primary px-4 py-2 text-xs font-bold text-ink hover:opacity-90"
          >
            + Quick demo order
          </button>
          <Link
            href={`/s/${shop.slug}`}
            className="block pt-1 text-center text-xs text-cream/70 hover:text-primary"
          >
            Back to the site
          </Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="lg:hidden">
          <KitchenHeader
            shop={shop}
            takingOrders={takingOrders}
            onToggleTakingOrders={() => void handleToggleTakingOrders()}
          />
        </div>

        <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4 lg:p-8">
          <ProofKpiStrip orders={orders} enquiries={enquiries} />

          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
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
              <button
                type="button"
                aria-pressed={tab === 'prep'}
                onClick={() => setTab('prep')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'prep' ? 'bg-ink text-cream' : 'text-ink/80'
                }`}
              >
                Bake list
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
          ) : tab === 'prep' ? (
            <PrepListView orders={filteredOrders} products={products} />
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
    </div>
  );
}
