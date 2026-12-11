"use client";

import { useRef } from "react";
import { ensureGsapRegistered, gsap, useGSAP } from "@/lib/anim/gsap";
import { usePrefersReducedMotion } from "@/lib/anim/reduced-motion";
import type { Product, ShopConfig } from "@/lib/types";
import { ProductVisual } from "@/components/ui/ProductVisual";

interface HowItWorksProps {
  shop: ShopConfig;
  products: Product[];
}

/**
 * Pinned horizontal scroll section illustrating the 4-step pre-order journey.
 */
export function HowItWorks({ shop, products }: HowItWorksProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const sampleProducts = products.filter((p) => p.active).slice(0, 3);

  useGSAP(
    () => {
      if (!ensureGsapRegistered() || reduced || typeof window === "undefined")
        return;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const track = trackRef.current;
        const container = sectionRef.current;
        if (!track || !container) return;

        const distance = () =>
          Math.max(0, track.scrollWidth - container.clientWidth + 480);
        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: container,
            start: "top top",
            end: () => `+=${Math.max(500, distance())}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });
        return () => tween.kill();
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [reduced] },
  );

  // The side margins live on a wrapper: GSAP pins the section at full screen
  // width when the pinned element itself carries margins, which made the
  // whole page scroll sideways on desktop.
  return (
    <div className="mx-3 my-12 sm:mx-6">
      <section
        ref={sectionRef}
        className="overflow-hidden rounded-[var(--radius-modal)] bg-ink px-6 py-14 text-cream lg:px-12 lg:py-20"
      >
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-4">
            <p className="text-[11px] font-bold tracking-[0.16em] text-primary uppercase">
              How it works
            </p>
            <h2 className="font-display text-3xl leading-tight font-extrabold text-cream sm:text-4xl">
              From a tap on your phone to a box at your door.
            </h2>
            <p className="text-sm leading-relaxed text-cream/75">
              No endless DM back-and-forth. Pick treats, choose your day,
              confirm on WhatsApp—the kitchen preps fresh for your slot.
            </p>
          </div>

          <div className="overflow-hidden lg:col-span-8">
            <div
              ref={trackRef}
              className="grid gap-4 sm:grid-cols-2 lg:flex lg:w-max lg:gap-5"
            >
              {/* Card 01 */}
              <div className="flex flex-col justify-between rounded-[24px] bg-primary p-6 text-ink lg:w-[300px]">
                <span className="text-xs font-bold text-ink/85">01</span>
                <div className="my-5 flex items-center justify-center gap-2">
                  {sampleProducts.map((p) => (
                    <div key={p.id} className="h-16 w-16">
                      <ProductVisual
                        name={p.name}
                        shape={p.shape}
                        bg="transparent"
                        image={p.image}
                        withShadow={false}
                        className="h-full w-full p-0"
                      />
                    </div>
                  ))}
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold">
                    Pick your treats
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink/85">
                    Mix macarons, mini cheesecakes, cakes, and cinnamon rolls
                    into one tray.
                  </p>
                </div>
              </div>

              {/* Card 02: Receipt + NEW stamp */}
              <div className="flex flex-col justify-between rounded-[24px] bg-butter p-6 text-ink lg:w-[300px]">
                <span className="text-xs font-bold text-ink/85">02</span>
                <div className="receipt-zigzag relative my-4 rounded-xl bg-cream p-3.5 text-[11px] shadow-sm">
                  <div className="flex items-center justify-between font-bold">
                    <span>{shop.orderPrefix}-4F88</span>
                    <span className="-rotate-6 rounded border border-accent px-1.5 py-0.5 text-[10px] font-extrabold text-accent">
                      NEW
                    </span>
                  </div>
                  <p className="mt-2 text-ink/70">Box of 6 · Counter pickup</p>
                  <p className="text-ink/70">Fri · {shop.slots[0]?.label}</p>
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold">
                    Lands on the kitchen board
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink/85">
                    The moment you confirm, your order appears live with its due
                    slot and notes.
                  </p>
                </div>
              </div>

              {/* Card 03: Day ring */}
              <div className="flex flex-col justify-between rounded-[24px] bg-cream p-6 text-ink lg:w-[300px]">
                <span className="text-xs font-bold text-ink/85">03</span>
                <div className="my-5 flex flex-wrap justify-center gap-1.5">
                  {["Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                    <span
                      key={d}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        i === 1
                          ? "bg-ink text-cream ring-2 ring-accent ring-offset-2"
                          : "bg-butter/70 text-ink/70"
                      }`}
                    >
                      {d}
                    </span>
                  ))}
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold">
                    Baked on the day you pick
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink/85">
                    Nothing sits on a shelf. Lead times ensure your batch is
                    freshly finished.
                  </p>
                </div>
              </div>

              {/* Card 04: Sealed box */}
              <div className="flex flex-col justify-between rounded-[24px] bg-primary/90 p-6 text-ink lg:w-[300px]">
                <span className="text-xs font-bold text-ink/85">04</span>
                <div className="my-5 flex justify-center">
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-cream shadow-md">
                    <span className="absolute inset-y-0 left-1/2 w-px bg-ink/15" />
                    <span className="font-display flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-cream/50 bg-ink text-sm font-extrabold text-cream">
                      {shop.monogram ?? shop.orderPrefix}
                    </span>
                  </div>
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold">
                    Packed by hand
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink/85">
                    Sealed for counter pickup in {shop.area} or scheduled
                    delivery.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
