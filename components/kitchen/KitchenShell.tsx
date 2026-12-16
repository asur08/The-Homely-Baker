'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BookOpen, ChartColumn, ClipboardList, LayoutGrid, MessageSquareHeart, MessageSquareMore, Plus, Settings, Share2, Tag, Users, Wallet } from 'lucide-react';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { getOrderRepository, getShopAdminRepository, isPracticeMode, type ShopAdminRepository } from '@/lib/repo';
import type { ConvertEnquiryOverrides, CreateOfferInput, SaveQuoteInput } from '@/lib/repo/types';
import type { Enquiry, Order, OrderFeedback, OrderStatus, PaymentStatus, Product, ShopConfig, ShopCopy, ShopOffer } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';
import { BrandBundtIcon } from '@/components/brand/BrandLogo';
import { BRAND_NAME } from '@/lib/brand';
import { EnquiryCard } from '@/components/kitchen/EnquiryCard';
import { FeedbackListView } from '@/components/kitchen/FeedbackListView';
import { KitchenBoardView, type DayFilter } from '@/components/kitchen/KitchenBoardView';
import { KitchenHeader } from '@/components/kitchen/KitchenHeader';
import { KitchenGroupTabs, KitchenSidebarTabs, type KitchenTab, type KitchenTabItem } from '@/components/kitchen/KitchenTabs';
import { MenuView } from '@/components/kitchen/MenuView';
import { SettingsView } from '@/components/kitchen/SettingsView';
import { DataExportCard } from '@/components/kitchen/DataExportCard';
import { FssaiCard } from '@/components/kitchen/FssaiCard';
import { OffersManagerView } from '@/components/kitchen/OffersManagerView';
import { PrepListView } from '@/components/kitchen/PrepListView';
import { ProofKpiStrip } from '@/components/kitchen/ProofKpiStrip';
import { ShareKitView } from '@/components/kitchen/ShareKitView';
import { CustomersView } from '@/components/kitchen/CustomersView';
import { InsightsView } from '@/components/kitchen/InsightsView';
import { MoneyView } from '@/components/kitchen/MoneyView';
import { useBusinessBook } from '@/components/kitchen/useBusinessBook';
import { AlertsToggle } from '@/components/kitchen/AlertsToggle';
import { useOrderAlerts } from '@/components/kitchen/useOrderAlerts';
import { buildDemoEnquiryInput, buildDemoOrderInput } from '@/components/kitchen/kitchen-demo';

interface KitchenShellProps {
  shop: ShopConfig;
  products: Product[];
  /** Page copy, for the pause message in Settings. */
  copy?: ShopCopy | null;
  /** Product ids marked sold out today (IST). */
  soldOutToday?: string[];
  /** Shown at the top of the main column, e.g. the welcome banner after sign-up. */
  banner?: ReactNode;
}

/**
 * Mobile-first 375px kitchen board with live repo subscription, Proof KPIs, and Enquiry quoting.
 */
export function KitchenShell({ shop, products, copy = null, soldOutToday = [], banner = null }: KitchenShellProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [offers, setOffers] = useState<ShopOffer[]>([]);
  const [feedback, setFeedback] = useState<OrderFeedback[]>([]);
  const [takingOrders, setTakingOrders] = useState(true);
  const [tab, setTab] = useState<KitchenTab>('board');
  const [chime, setChime] = useState(true);
  const [admin, setAdmin] = useState<ShopAdminRepository | null>(null);
  const [liveShop, setLiveShop] = useState(shop);
  const [liveCopy, setLiveCopy] = useState(copy);
  const [dayFilter, setDayFilter] = useState<DayFilter>('all');
  const [loaded, setLoaded] = useState(false);

  const book = useBusinessBook(shop.slug);
  // Practice buttons make sample orders: fine in the demo, never in a real shop's books.
  const practice = isPracticeMode();

  useOrderAlerts(orders, { chime, shopName: liveShop.name, ready: loaded });

  const todayIst = toIstDateString(new Date());
  const tomorrowIst = addDaysToDateString(todayIst, 1);

  const refresh = useCallback(async () => {
    const repo = getOrderRepository();
    const [nextOrders, nextEnquiries, nextOffers, nextFeedback, settings] = await Promise.all([
      repo.listOrders(shop.slug),
      repo.listEnquiries(shop.slug),
      repo.listOffers(shop.slug),
      repo.listFeedback(shop.slug),
      repo.getSettings(shop.slug),
    ]);
    setOrders(nextOrders);
    setEnquiries(nextEnquiries);
    setOffers(nextOffers);
    setFeedback(nextFeedback);
    setTakingOrders(settings.takingOrders);
    setChime(settings.chime ?? true);
    setLoaded(true);
  }, [shop.slug]);

  useEffect(() => {
    getShopAdminRepository()
      .then(setAdmin)
      .catch(() => pushToast("Couldn't load menu editing", 'accent'));
  }, []);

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

  const tabs: KitchenTabItem[] = [
    { id: 'board', label: 'Board', Icon: LayoutGrid, count: orders.length },
    { id: 'enquiries', label: 'Enquiries', Icon: MessageSquareMore, count: enquiries.length },
    { id: 'prep', label: 'Bake list', Icon: ClipboardList },
    { id: 'customers', label: 'Customers', Icon: Users },
    { id: 'money', label: 'Money', Icon: Wallet },
    { id: 'insights', label: 'Insights', Icon: ChartColumn },
    { id: 'offers', label: 'Offers', Icon: Tag, count: offers.filter((o) => o.active).length },
    { id: 'feedback', label: 'Feedback', Icon: MessageSquareHeart, count: feedback.length },
    { id: 'menu', label: 'Menu', Icon: BookOpen },
    { id: 'share', label: 'Share', Icon: Share2 },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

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

  const handleSaveOffer = (input: CreateOfferInput) =>
    runMutation(async () => {
      const saved = await getOrderRepository().upsertOffer(shop.slug, input);
      pushToast('Hero offer published', 'success');
      return saved;
    }, 'Unable to publish offer');

  const handleToggleOffer = async (offerId: string, active: boolean) => {
    await runMutation(async () => {
      const updated = await getOrderRepository().toggleOffer(shop.slug, offerId, active);
      pushToast(updated.active ? 'Offer live on Hero' : 'Offer paused', 'info');
    });
  };

  const handleDeleteOffer = async (offerId: string) => {
    await runMutation(async () => {
      await getOrderRepository().deleteOffer(shop.slug, offerId);
      pushToast('Offer deleted', 'info');
    });
  };

  return (
    <div className="min-h-screen bg-cream pb-10 lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-ink/12 bg-ink p-5 text-cream lg:flex print:hidden">
        <div className="space-y-6">
          <div className="border-b border-cream/15 pb-4">
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-2.5 rounded-[var(--radius-tile)] text-cream/85 hover:text-cream"
            >
              <BrandBundtIcon className="h-8 w-8 shrink-0" />
              <span className="font-heading text-sm font-semibold tracking-tight whitespace-nowrap">{BRAND_NAME}</span>
            </Link>
            <h1 className="font-display text-xl font-bold text-cream">{liveShop.name}</h1>
            <p className="mt-0.5 text-sm text-cream/65">Kitchen Workbench</p>
          </div>

          <KitchenSidebarTabs tabs={tabs} tab={tab} onSelect={setTab} />
        </div>

        <div className="space-y-2.5 border-t border-cream/15 pt-4">
          <button
            type="button"
            onClick={() => void handleToggleTakingOrders()}
            className="flex w-full items-center justify-between rounded-[var(--radius-tile)] bg-cream/10 px-3.5 py-2.5 text-sm font-semibold text-cream hover:bg-cream/15"
          >
            <span className="inline-flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${takingOrders ? 'bg-success' : 'bg-accent'}`}
              />
              {takingOrders ? 'Taking orders' : 'Paused'}
            </span>
          </button>
          {practice && (
            <button
              type="button"
              onClick={() => void handleSimulateOrder()}
              className="w-full rounded-[var(--radius-button)] bg-primary px-4 py-2 text-sm font-bold text-ink hover:opacity-90"
            >
              + Quick demo order
            </button>
          )}
          <Link
            href={`/s/${shop.slug}`}
            className="block pt-1 text-center text-sm text-cream/70 hover:text-primary"
          >
            Back to the site
          </Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="lg:hidden print:hidden">
          <KitchenHeader
            shop={liveShop}
            takingOrders={takingOrders}
            onToggleTakingOrders={() => void handleToggleTakingOrders()}
          />
        </div>

        <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4 lg:p-8">
          {banner}
          <div className="flex justify-end print:hidden">
            <AlertsToggle />
          </div>
          <div className="print:hidden">
            <ProofKpiStrip orders={orders} enquiries={enquiries} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="w-full sm:w-auto sm:flex-1 lg:hidden">
              <KitchenGroupTabs tabs={tabs} tab={tab} onSelect={setTab} />
            </div>

            {practice && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSimulateOrder()}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-button)] border border-ink/20 bg-cream px-4 text-sm font-semibold text-ink hover:bg-butter"
                >
                  <Plus className="h-3.5 w-3.5 text-accent" />
                  Simulate order
                </button>
                <button
                  type="button"
                  onClick={() => void handleSimulateEnquiry()}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-button)] border border-ink/20 bg-cream px-4 text-sm font-semibold text-ink hover:bg-butter"
                >
                  <Plus className="h-3.5 w-3.5 text-accent" />
                  Simulate enquiry
                </button>
              </div>
            )}
          </div>

          {tab === 'board' ? (
            <KitchenBoardView
              shop={liveShop}
              products={products}
              orders={filteredOrders}
              dayFilter={dayFilter}
              onDayFilterChange={setDayFilter}
              onUpdateStatus={handleUpdateStatus}
              onUpdatePayment={handleUpdatePayment}
            />
          ) : tab === 'prep' ? (
            <PrepListView orders={filteredOrders} products={products} />
          ) : tab === 'customers' ? (
            <CustomersView shop={liveShop} orders={orders} enquiries={enquiries} products={products} today={todayIst} />
          ) : tab === 'money' ? (
            <MoneyView shop={liveShop} orders={orders} enquiries={enquiries} products={products} book={book} today={todayIst} />
          ) : tab === 'insights' ? (
            <InsightsView shop={liveShop} orders={orders} products={products} book={book} today={todayIst} />
          ) : tab === 'offers' ? (
            <OffersManagerView
              shop={liveShop}
              offers={offers}
              onSaveOffer={handleSaveOffer}
              onToggleOffer={handleToggleOffer}
              onDeleteOffer={handleDeleteOffer}
            />
          ) : tab === 'feedback' ? (
            <FeedbackListView shop={liveShop} feedback={feedback} orders={orders} />
          ) : tab === 'menu' ? (
            admin ? (
              <MenuView shop={liveShop} repo={admin} soldOutToday={soldOutToday} />
            ) : (
              <p className="text-sm text-ink/70">Loading menu editor…</p>
            )
          ) : tab === 'share' ? (
            <ShareKitView shop={liveShop} />
          ) : tab === 'settings' ? (
            <div className="space-y-6">
              <FssaiCard shop={liveShop} />
              <DataExportCard
                ready={loaded}
                data={{ shop: liveShop, products, orders, enquiries, feedback, offers, expenses: book.expenses, productCosts: book.costs }}
              />
              {admin &&
                (liveCopy ? (
                  <SettingsView
                    key={String(chime)}
                    shop={liveShop}
                    copy={liveCopy}
                    chime={chime}
                    repo={admin}
                    onSaved={(saved, meta) => {
                      setLiveShop(saved);
                      if (meta?.copy) setLiveCopy(meta.copy);
                      if (meta?.chime !== undefined) setChime(meta.chime);
                    }}
                  />
                ) : (
                  <p className="text-sm">Settings are not available for this shop yet.</p>
                ))}
            </div>
          ) : enquiries.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-butter/30 p-6 text-center text-sm text-ink/70">
              No custom cake enquiries yet.{practice ? ' Submit one on /custom or tap + Simulate enquiry.' : ' They appear here when a customer asks for a custom cake.'}
            </div>
          ) : (
            <div className="space-y-3">
              {enquiries.map((enquiry) => (
                <EnquiryCard
                  key={enquiry.id}
                  shop={liveShop}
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
