import './order-book.css';
import { isLiveMode } from '@/lib/repo';
import { SHOW_PLAN_PRICES } from '@/lib/platform-plans';
import { Pricing } from '@/components/landing/Pricing';
import { BookNav } from '@/components/orderbook/BookNav';
import { BookHero } from '@/components/orderbook/BookHero';
import { ChatToSlip } from '@/components/orderbook/ChatToSlip';
import { OrderPageBand } from '@/components/orderbook/OrderPageBand';
import { BoardBand } from '@/components/orderbook/BoardBand';
import { DesignsBand } from '@/components/orderbook/DesignsBand';
import { StepsBand } from '@/components/orderbook/StepsBand';
import { QuestionsBand } from '@/components/orderbook/QuestionsBand';
import { BookClose } from '@/components/orderbook/BookClose';

/**
 * The platform's landing page for home bakers: "the order book" (DESIGN.md, "Landing page").
 * Sample-shop links only appear in demo mode, where the sample shops exist; the link check only
 * runs in live mode, where there is a database to ask.
 */
export default function PlatformPage() {
  const live = isLiveMode();
  // The hero tells a celebration-cake story, so the sample opens on that cake.
  const sampleHref = live ? null : '/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake';

  return (
    <main data-book className="min-h-screen antialiased">
      <BookNav />
      <BookHero live={live} sampleHref={sampleHref} />
      <ChatToSlip />
      <OrderPageBand sampleHref={sampleHref} />
      <BoardBand />
      <DesignsBand />
      <StepsBand />
      {/* Hidden during the free launch (till 31 March 2027): see SHOW_PLAN_PRICES. */}
      {SHOW_PLAN_PRICES && <Pricing />}
      <QuestionsBand />
      <BookClose live={live} />
    </main>
  );
}
