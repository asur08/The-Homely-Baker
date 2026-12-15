'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ClipboardList, LayoutGrid, MessageSquareHeart, MessageSquareMore, Plus, Settings, Tag } from 'lucide-react';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { getOrderRepository, getShopAdminRepository } from '@/lib/repo';
import type { ConvertEnquiryOverrides, CreateOfferInput, SaveQuoteInput } from '@/lib/repo/types';
import type { Enquiry, Order, OrderFeedback, OrderStatus, PaymentStatus, Product, ShopConfig, ShopCopy, ShopOffer } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';
import { EnquiryCard } from '@/components/kitchen/EnquiryCard';
import { FeedbackListView } from '@/components/kitchen/FeedbackListView';
import { KitchenBoardView, type DayFilter } from '@/components/kitchen/KitchenBoardView';
import { KitchenHeader } from '@/components/kitchen/KitchenHeader';
import { OffersManagerView } from '@/components/kitchen/OffersManagerView';
import { PrepListView } from '@/components/kitchen/PrepListView';
import { ProofKpiStrip } from '@/components/kitchen/ProofKpiStrip';
import { buildDemoEnquiryInput, buildDemoOrderInput } from '@/components/kitchen/kitchen-demo';
import { MenuView } from '@/components/kitchen/MenuView';
import { SettingsView } from '@/components/kitchen/SettingsView';
import { WelcomeBanner } from '@/components/kitchen/WelcomeBanner';
import { LogoutButton } from '@/components/kitchen/LogoutButton';

interface KitchenShellProps {
  shop: ShopConfig;
  products: Product[];
  copy?: ShopCopy | null;
  /** Just signed up: show the shop link to share. */
  welcome?: boolean;
  /** Live mode: show Log out (sidebar and phone header). */
  canLogOut?: boolean;
}

type KitchenTab = 'board' | 'enquiries' | 'prep' | 'offers' | 'feedback' | 'menu' | 'settings';

/**
 * Mobile-first 375px kitchen board with live repo subscription, Proof KPIs, and Enquiry quoting.
 */
export function KitchenShell({ shop, products, copy = null, welcome = false, canLogOut = false }: KitchenShellProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [offers, setOffers] = useState<ShopOffer[]>([]);
  const [feedback, setFeedback] = useState<OrderFeedback[]>([]);
  const [takingOrders, setTakingOrders] = useState(true);
  const [tab, setTab] = useState<KitchenTab>('board');
  const [chime, setChime] = useState(true);
  const admin = useMemo(() => getShopAdminRepository(), []);
  const [dayFilter, setDayFilter] = useState<DayFilter>('all');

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
            <button
              type="button"
              role="menuitem"
              onClick={() => setTab('offers')}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                tab === 'offers' ? 'bg-primary text-ink' : 'text-cream/85 hover:bg-cream/10'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Offers
              </span>
              <span>{offers.filter((o) => o.active).length}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setTab('feedback')}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                tab === 'feedback' ? 'bg-primary text-ink' : 'text-cream/85 hover:bg-cream/10'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <MessageSquareHeart className="h-4 w-4" />
                Feedback
              </span>
              <span>{feedback.length}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setTab('menu')}
              className={`flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                tab === 'menu' ? 'bg-primary text-ink' : 'text-cream/85 hover:bg-cream/10'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>Menu</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setTab('settings')}
              className={`flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                tab === 'settings' ? 'bg-primary text-ink' : 'text-cream/85 hover:bg-cream/10'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>Settings</span>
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
          {canLogOut && (
            <LogoutButton className="flex w-full items-center justify-center gap-1.5 rounded-full border border-cream/25 px-4 py-2 text-xs font-semibold text-cream/85 hover:bg-cream/10" />
          )}
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="lg:hidden">
          <KitchenHeader
            shop={shop}
            takingOrders={takingOrders}
            onToggleTakingOrders={() => void handleToggleTakingOrders()}
            canLogOut={canLogOut}
          />
        </div>

        <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4 lg:p-8">
          {welcome && <WelcomeBanner slug={shop.slug} />}
          <ProofKpiStrip orders={orders} enquiries={enquiries} />

          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="inline-flex flex-wrap rounded-full border border-ink/15 bg-butter/50 p-1">
              <button
                type="button"
                aria-pressed={tab === 'board'}
                onClick={() => setTab('board')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'board' ? 'bg-ink text-cream' : 'text-ink/80'
                }`}
              >
                Board ({orders.length})
              </button>
              <button
                type="button"
                aria-pressed={tab === 'enquiries'}
                onClick={() => setTab('enquiries')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'enquiries' ? 'bg-ink text-cream' : 'text-ink/80'
                }`}
              >
                Enquiries ({enquiries.length})
              </button>
              <button
                type="button"
                aria-pressed={tab === 'prep'}
                onClick={() => setTab('prep')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'prep' ? 'bg-ink text-cream' : 'text-ink/80'
                }`}
              >
                Bake list
              </button>
              <button
                type="button"
                aria-pressed={tab === 'offers'}
                onClick={() => setTab('offers')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'offers' ? 'bg-ink text-cream' : 'text-ink/80'
                }`}
              >
                Offers ({offers.filter((o) => o.active).length})
              </button>
              <button
                type="button"
                aria-pressed={tab === 'feedback'}
                onClick={() => setTab('feedback')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'feedback' ? 'bg-ink text-cream' : 'text-ink/80'
                }`}
              >
                Feedback ({feedback.length})
              </button>
              <button
                type="button"
                aria-pressed={tab === 'menu'}
                onClick={() => setTab('menu')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'menu' ? 'bg-ink text-cream' : 'text-ink/80'
                }`}
              >
                Menu
              </button>
              <button
                type="button"
                aria-pressed={tab === 'settings'}
                onClick={() => setTab('settings')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'settings' ? 'bg-ink text-cream' : 'text-ink/80'
                }`}
              >
                Settings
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
          ) : tab === 'offers' ? (
            <OffersManagerView
              shop={shop}
              offers={offers}
              onSaveOffer={handleSaveOffer}
              onToggleOffer={handleToggleOffer}
              onDeleteOffer={handleDeleteOffer}
            />
          ) : tab === 'feedback' ? (
            <FeedbackListView shop={shop} feedback={feedback} orders={orders} />
          ) : tab === 'menu' ? (
            <MenuView shop={shop} admin={admin} />
          ) : tab === 'settings' ? (
            <SettingsView shop={shop} copy={copy} admin={admin} chime={chime} />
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
