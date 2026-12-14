import { Eyebrow, Wave, sectionTitle } from '@/components/landing/Decor';
import { PricingPlans } from '@/components/landing/PricingPlans';

/** Plans drawn as cake boxes tied with bows, on a mint band, with a monthly / yearly switch. */
export function Pricing() {
  return (
    <>
      <section id="pricing" className="relative z-[1] scroll-mt-20 bg-bk-mint px-5 pt-20 pb-24 sm:px-6 lg:pt-24 lg:pb-28">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-10">
          <div className="bk-rise mx-auto flex max-w-[680px] flex-col items-center gap-2.5 text-center">
            <Eyebrow>pricing</Eyebrow>
            <h2 className={sectionTitle}>Start free. Pay when it&apos;s working for you.</h2>
            <p className="text-lg text-bk-pine">
              No commission on any order. Customers pay you directly by UPI. Prices include GST.
            </p>
          </div>
          <PricingPlans />
        </div>
      </section>
      <Wave from="mint" to="cream" />
    </>
  );
}
