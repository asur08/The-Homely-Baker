'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BookOpen, ChartColumn, ClipboardList, LayoutGrid, MessageSquareHeart, MessageSquareMore, Plus, Settings, Share2, Tag, Users, Wallet } from 'lucide-react';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { getOrderRepository, getShopAdminRepository, isLiveMode, isPracticeMode, type ShopAdminRepository } from '@/lib/repo';
import type { ConvertEnquiryOverrides, CreateOfferInput, SaveQuoteInput } from '@/lib/repo/types';
import type { Enquiry, Order, OrderFeedback, OrderStatus, PaymentStatus, Product, ShopConfig, ShopCopy, ShopOffer } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';
import { BrandBundtIcon } from '@/components/brand/BrandLogo';
import { BRAND_NAME } from '@/lib/brand';
import { EnquiryCard } from '@/components/kitchen/EnquiryCard';
import { FeedbackListView } from '@/components/kitchen/FeedbackListView';
import { KitchenBoardView, type DayFilter } from '@/components/kitchen/KitchenBoardView';
import { GettingStarted } from '@/components/kitchen/GettingStarted';
import { KitchenHeader, TakingOrdersSwitch } from '@/components/kitchen/KitchenHeader';
import { KitchenGroupTabs, KitchenSidebarTabs, groupOfTab, type KitchenTab, type KitchenTabItem } from '@/components/kitchen/KitchenTabs';
import { KitchenHello } from '@/components/kitchen/KitchenHello';
import { Floating, KitchenEmpty } from '@/components/kitchen/KitchenDecor';
import { Cupcake } from '@/components/landing/Decor';
import { MenuView } from '@/components/kitchen/MenuView';
import { SettingsView } from '@/components/kitchen/SettingsView';
import { DataExportCard } from '@/components/kitchen/DataExportCard';
import { FssaiCard } from '@/components/kitchen/FssaiCard';
import { SafetyNotice } from '@/components/kitchen/SafetyNotice';
import { OffersManagerView } from '@/components/kitchen/OffersManagerView';
import { PrepListView } from '@/components/kitchen/PrepListView';
import { ProofKpiStrip } from '@/components/kitchen/ProofKpiStrip';
import { ShareKitView } from '@/components/kitchen/ShareKitView';
import { GoLiveBanner } from '@/components/kitchen/GoLiveBanner';
import { useGoLive } from '@/components/kitchen/use-go-live';
import { CustomersView } from '@/components/kitchen/CustomersView';
import { InsightsView } from '@/components/kitchen/InsightsView';
import { MoneyView } from '@/components/kitchen/MoneyView';
import { useBusinessBook } from '@/components/kitchen/useBusinessBook';
import { AlertsToggle } from '@/components/kitchen/AlertsToggle';
import { DeleteShopCard } from '@/components/kitchen/DeleteShopCard';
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
 * The baker's kitchen: a chocolate sidebar (desktop) or header (phone), a warm hello with the day's
 * numbers on the Today tabs, and the eleven views below. Looks: DESIGN.md, "Kitchen".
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
  /** The last load failed (weak signal, database hiccup): say so instead of showing an empty board. */
  const [loadFailed, setLoadFailed] = useState(false);

  const book = useBusinessBook(shop.slug);
  // Not live until the FSSAI number is checked: a banner says what is left, the Share tab waits.
  const goLive = useGoLive(liveShop);
  const openFssai = useCallback(() => {
    setTab('settings');
    // The FSSAI card is the first thing on Settings; bring it into view once it has rendered.
    window.setTimeout(() => document.getElementById('fssai-card-title')?.scrollIntoView({ block: 'center' }), 50);
  }, []);
  // Practice buttons make sample orders: fine in the demo, never in a real shop's books.
  const practice = isPracticeMode();

  useOrderAlerts(orders, { chime, shopName: liveShop.name, ready: loaded });

  const todayIst = toIstDateString(new Date());
  const tomorrowIst = addDaysToDateString(todayIst, 1);

  const refresh = useCallback(async () => {
    const repo = getOrderRepository();
    let loadedLists;
    try {
      loadedLists = await Promise.all([
        repo.listOrders(shop.slug),
        repo.listEnquiries(shop.slug),
        repo.listOffers(shop.slug),
        repo.listFeedback(shop.slug),
        repo.getSettings(shop.slug),
      ]);
    } catch (err) {
      console.error('[kitchen] could not load orders', err);
      setLoadFailed(true);
      return;
    }
    const [nextOrders, nextEnquiries, nextOffers, nextFeedback, settings] = loadedLists;
    setLoadFailed(false);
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

  const inToday = groupOfTab(tab) === 'today';

  return (
    <div data-kitchen className="min-h-screen pb-12 lg:flex">
      <aside className="relative hidden w-[17rem] shrink-0 bg-ink text-[#FFF3D6] lg:sticky lg:top-0 lg:flex lg:h-screen print:hidden">
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-5 overflow-y-auto px-4 pt-5 pb-4">
          <div className="space-y-4">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 rounded-full pr-2 text-[#FFF3D6]/85 hover:text-[#FFF3D6]"
              >
                <BrandBundtIcon className="h-8 w-8 shrink-0" />
                <span className="font-display text-[0.95rem] whitespace-nowrap">{BRAND_NAME}</span>
              </Link>
              <div className="relative mt-4 rounded-[22px] bg-white/[0.07] px-4 pt-3 pb-3.5">
                <p className="font-hand text-xl leading-none font-semibold text-[#F4A6B8]">your kitchen</p>
                <h1 className="mt-1 pr-12 font-display text-[1.3rem] leading-[1.15] text-[#FFF3D6]">{liveShop.name}</h1>
                <Floating className="absolute -top-3 -right-1 w-14" tilt={6} dur={3.6}>
                  <Cupcake onDark className="h-full w-full" />
                </Floating>
              </div>
            </div>

            <KitchenSidebarTabs tabs={tabs} tab={tab} onSelect={setTab} />
          </div>

          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <TakingOrdersSwitch
              asSwitch={false}
              takingOrders={takingOrders}
              onToggle={() => void handleToggleTakingOrders()}
              className="w-full"
            />
            {practice && (
              <button type="button" onClick={() => void handleSimulateOrder()} className="k-btn k-honey w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Quick demo order
              </button>
            )}
            <Link
              href={`/s/${shop.slug}`}
              className="block pt-1 text-center text-sm font-semibold text-[#FFF3D6]/75 hover:text-[#F6D58E]"
            >
              Back to the site
            </Link>
          </div>
        </div>
        {/* Frosting scallops down the sidebar's edge. */}
        <span aria-hidden="true" className="k-scallop-y absolute top-0 -right-2.5 bottom-0 w-2.5 bg-ink" />
      </aside>

      <div className="min-w-0 flex-1">
        <div className="lg:hidden print:hidden">
          <KitchenHeader
            shop={liveShop}
            takingOrders={takingOrders}
            onToggleTakingOrders={() => void handleToggleTakingOrders()}
          />
        </div>

        <main className="mx-auto max-w-5xl space-y-5 px-4 pt-3 lg:px-10 lg:pt-8">
          {goLive.loaded && goLive.state.live && banner}
          <GoLiveBanner view={goLive} onOpenFssai={openFssai} />
          {loadFailed && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-cream px-4 py-3 print:hidden"
            >
              <p className="text-sm font-semibold text-ink">
                {loaded
                  ? "We couldn't refresh your orders, so this list may be out of date."
                  : "We couldn't load your orders. Your orders are safe."}{' '}
                <span className="font-normal text-ink/80">Check your internet and try again.</span>
              </p>
              <button type="button" onClick={() => void refresh()} className="k-btn-quiet min-h-11 px-4 text-sm">
                Try again
              </button>
            </div>
          )}
          <SafetyNotice slug={liveShop.slug} />
          <div className="lg:hidden print:hidden">
            <KitchenGroupTabs tabs={tabs} tab={tab} onSelect={setTab} />
          </div>
          {inToday ? (
            <div className="space-y-4 print:hidden">
              <KitchenHello shopName={liveShop.name} orders={orders} enquiries={enquiries} today={todayIst}>
                <AlertsToggle slug={shop.slug} />
              </KitchenHello>
              <ProofKpiStrip orders={orders} enquiries={enquiries} />
            </div>
          ) : (
            <div className="flex justify-end print:hidden">
              <AlertsToggle slug={shop.slug} />
            </div>
          )}

          {practice && (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <span className="font-hand text-xl leading-none font-semibold text-ink/70">try it out:</span>
              <button type="button" onClick={() => void handleSimulateOrder()} className="k-btn-quiet min-h-11 px-4 text-sm">
                <Plus className="h-4 w-4 text-accent" aria-hidden="true" />
                Simulate order
              </button>
              <button type="button" onClick={() => void handleSimulateEnquiry()} className="k-btn-quiet min-h-11 px-4 text-sm">
                <Plus className="h-4 w-4 text-accent" aria-hidden="true" />
                Simulate enquiry
              </button>
            </div>
          )}

          <div key={tab} className="k-view">
          {tab === 'board' && !practice && orders.length === 0 && (
            <div className="mb-4">
              <GettingStarted shop={liveShop} products={products} onOpenTab={setTab} />
            </div>
          )}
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
              <MenuView shop={liveShop} repo={admin} soldOutToday={soldOutToday} onShopChange={setLiveShop} />
            ) : (
              <p className="text-sm text-ink/70">Loading menu editor…</p>
            )
          ) : tab === 'share' ? (
            <ShareKitView shop={liveShop} live={goLive.state.live} onOpenFssai={openFssai} />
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
              {admin?.editable && isLiveMode() && <DeleteShopCard slug={liveShop.slug} />}
            </div>
          ) : enquiries.length === 0 ? (
            <KitchenEmpty art="donut">
              No custom cake enquiries yet.{practice ? ' Submit one on /custom or tap + Simulate enquiry.' : ' They appear here when a customer asks for a custom cake.'}
            </KitchenEmpty>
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
          </div>
        </main>
      </div>
    </div>
  );
}
