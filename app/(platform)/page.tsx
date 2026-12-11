import { isLiveMode } from '@/lib/repo';
import { LandingNav } from '@/components/landing/LandingNav';
import { Hero } from '@/components/landing/Hero';
import { ChatLosses } from '@/components/landing/ChatLosses';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { CustomerView } from '@/components/landing/CustomerView';
import { DesignShelf } from '@/components/landing/DesignShelf';
import { BakerSide } from '@/components/landing/BakerSide';
import { Pricing } from '@/components/landing/Pricing';
import { Faq } from '@/components/landing/Faq';
import { FinalCta } from '@/components/landing/FinalCta';

/**
 * The platform's landing page, for Kerala home bakers (see DESIGN.md for the look).
 * Sample-shop links only appear in demo mode, where the sample shops exist.
 */
export default function PlatformPage() {
  const demo = !isLiveMode();
  // The hero tells a celebration-cake story, so the sample opens on that cake.
  const sampleHref = demo ? '/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake' : null;

  return (
    <main data-landing className="min-h-screen bg-paper font-sans text-sign antialiased">
      <LandingNav />
      <Hero sampleHref={sampleHref} />
      <ChatLosses />
      <HowItWorks />
      <CustomerView sampleHref={sampleHref} />
      <DesignShelf canTry={demo} />
      <BakerSide />
      <Pricing />
      <Faq />
      <FinalCta />
    </main>
  );
}
