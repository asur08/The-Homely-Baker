import { isLiveMode } from '@/lib/repo';
import { WarmNav } from '@/components/landing/WarmNav';
import { Sprinkles } from '@/components/landing/Decor';
import { Hero } from '@/components/landing/Hero';
import { ProofStrip } from '@/components/landing/ProofStrip';
import { ChatLosses } from '@/components/landing/ChatLosses';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { CustomerView } from '@/components/landing/CustomerView';
import { DesignShelf } from '@/components/landing/DesignShelf';
import { BakerSide } from '@/components/landing/BakerSide';
import { Pricing } from '@/components/landing/Pricing';
import { SHOW_PLAN_PRICES } from '@/lib/platform-plans';
import { Faq } from '@/components/landing/Faq';
import { WarmFooter } from '@/components/landing/WarmFooter';
import { SmoothScrollProvider } from '@/components/site/SmoothScrollProvider';

/**
 * The platform's landing page for home bakers, in its own warm, rounded look (see DESIGN.md, "Landing page").
 * Sample-shop links only appear in demo mode, where the sample shops exist.
 */
export default function PlatformPage() {
  const demo = !isLiveMode();
  // The hero tells a celebration-cake story, so the sample opens on that cake.
  const sampleHref = demo ? '/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake' : null;

  return (
    <main data-landing className="min-h-screen bg-bk-cream font-cosy text-bk-ink antialiased">
      {/* Smooth wheel scrolling on computers (Lenis); off with reduced motion. */}
      <SmoothScrollProvider>
        <WarmNav />
        <div className="relative overflow-hidden">
          <Sprinkles />
          <Hero sampleHref={sampleHref} />
        </div>
        <ProofStrip />
        <ChatLosses />
        <HowItWorks />
        <CustomerView sampleHref={sampleHref} />
        <DesignShelf canTry={demo} />
        <BakerSide />
        {/* Hidden during the free launch (till 31 March 2027): see SHOW_PLAN_PRICES. */}
        {SHOW_PLAN_PRICES && <Pricing />}
        <Faq />
        <WarmFooter />
      </SmoothScrollProvider>
    </main>
  );
}
