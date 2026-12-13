'use client';

import { useMemo, useRef, useState } from 'react';
import { EASE_POP, EASE_TRANSITION, ensureGsapRegistered, gsap, useGSAP } from '@/lib/anim/gsap';
import { prefersReducedMotion, usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import type { Order, Product, ProductShape, ShopConfig } from '@/lib/types';

interface OrderGiftAnimationProps {
  shop: Pick<ShopConfig, 'monogram' | 'orderPrefix'>;
  products: Product[];
  order: Pick<Order, 'lines'>;
}

interface TreatToken {
  key: string;
  shape: ProductShape;
  tint: string;
}

function extractTreatTokens(lines: Order['lines'], products: Product[]): TreatToken[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const tokens: TreatToken[] = [];

  for (let i = 0; i < lines.length && tokens.length < 4; i++) {
    const line = lines[i];
    if (line.type === 'box') {
      for (const item of line.items) {
        if (tokens.length >= 4) break;
        const product = byId.get(item.productId);
        tokens.push({
          key: `${i}-${item.productId}-${tokens.length}`,
          shape: product?.shape ?? 'round',
          tint: product?.bg ?? 'var(--c-primary)',
        });
      }
      continue;
    }

    const product = byId.get(line.productId);
    tokens.push({
      key: `${i}-${line.productId}`,
      shape: product?.shape ?? 'round',
      tint: product?.bg ?? 'var(--c-primary)',
    });
  }

  if (tokens.length === 0) {
    tokens.push({ key: 'default-treat', shape: 'round', tint: 'var(--c-primary)' });
  }
  return tokens;
}

/**
 * 4-beat inline SVG + GSAP gift-packing celebration on order confirmation:
 * treats drop into the open box -> flaps fold shut -> theme-accent ribbon wraps & bow ties -> monogram seals down.
 */
export function OrderGiftAnimation({ shop, products, order }: OrderGiftAnimationProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [settled, setSettled] = useState(() => reduced);
  const monogram = shop.monogram ?? shop.orderPrefix;
  const treats = useMemo(() => extractTreatTokens(order.lines, products), [order.lines, products]);

  useGSAP(
    () => {
      if (reduced || prefersReducedMotion() || !ensureGsapRegistered()) {
        setSettled(true);
        return;
      }

      gsap.set('[data-gift-treat]', { y: -38, autoAlpha: 0, scale: 0.72, transformOrigin: 'center center' });
      gsap.set('[data-gift-flap="left"]', { scaleX: 0.25, skewY: -10, autoAlpha: 0.35, transformOrigin: 'left center' });
      gsap.set('[data-gift-flap="right"]', { scaleX: 0.25, skewY: 10, autoAlpha: 0.35, transformOrigin: 'right center' });
      gsap.set('[data-gift-ribbon-h]', { scaleX: 0, transformOrigin: 'center center' });
      gsap.set('[data-gift-ribbon-v]', { scaleY: 0, transformOrigin: 'center center' });
      gsap.set('[data-gift-bow]', { scale: 0, autoAlpha: 0, transformOrigin: 'center center' });
      gsap.set('[data-gift-seal]', { scale: 1.55, rotation: -16, autoAlpha: 0, transformOrigin: 'center center' });
      gsap.set('[data-gift-burst]', { scale: 0.6, autoAlpha: 0, transformOrigin: 'center center' });

      const tl = gsap.timeline({
        onComplete: () => setSettled(true),
      });

      tl.to('[data-gift-treat]', {
        y: 0,
        autoAlpha: 1,
        scale: 1,
        duration: 0.42,
        stagger: 0.07,
        ease: 'back.out(1.4)',
      })
        .to(
          ['[data-gift-flap="left"]', '[data-gift-flap="right"]'],
          {
            scaleX: 1,
            skewY: 0,
            autoAlpha: 1,
            duration: 0.34,
            ease: EASE_TRANSITION,
          },
          '-=0.06',
        )
        .to(
          '[data-gift-ribbon-h]',
          {
            scaleX: 1,
            duration: 0.26,
            ease: EASE_TRANSITION,
          },
          '-=0.04',
        )
        .to(
          '[data-gift-ribbon-v]',
          {
            scaleY: 1,
            duration: 0.26,
            ease: EASE_TRANSITION,
          },
          '<',
        )
        .to(
          '[data-gift-bow]',
          {
            scale: 1,
            autoAlpha: 1,
            duration: 0.24,
            ease: EASE_POP,
          },
          '-=0.06',
        )
        .to(
          '[data-gift-seal]',
          {
            scale: 1,
            rotation: 0,
            autoAlpha: 1,
            duration: 0.26,
            ease: EASE_POP,
          },
          '-=0.08',
        )
        .to(
          '[data-gift-burst]',
          {
            scale: 1.35,
            autoAlpha: 0,
            duration: 0.42,
            ease: 'power2.out',
            startAt: { scale: 0.7, autoAlpha: 0.75 },
          },
          '<',
        );
    },
    { scope: stageRef, dependencies: [reduced, treats.length] },
  );

  const treatCount = treats.length;
  const startX = 90 - ((treatCount - 1) * 20) / 2;

  return (
    <div
      ref={stageRef}
      data-testid="order-gift-stage"
      data-settled={settled ? 'true' : 'false'}
      aria-hidden="true"
      className="relative flex h-28 w-44 items-center justify-center select-none"
    >
      <svg viewBox="0 0 180 124" className="h-full w-full overflow-visible">
        {/* Soft grounded shadow */}
        <ellipse cx="90" cy="112" rx="56" ry="7" fill="var(--c-ink)" opacity="0.12" />

        {/* Open box interior */}
        <rect
          x="36"
          y="34"
          width="108"
          height="72"
          rx="8"
          fill="var(--c-primary)"
          stroke="var(--c-ink)"
          strokeWidth="2"
        />

        {/* Treats dropping into the open box */}
        <g>
          {treats.map((treat, idx) => {
            const cx = startX + idx * 20;
            const cy = 44;
            return (
              <g key={treat.key} transform={`translate(${cx}, ${cy})`}>
                <g data-gift-treat={idx}>
                  {treat.shape === 'round' ? (
                    <>
                      <circle r="10" fill={treat.tint} stroke="var(--c-ink)" strokeWidth="1.6" />
                      <circle r="4" fill="var(--c-cream)" opacity="0.7" />
                    </>
                  ) : (
                    <>
                      <rect
                        x="-9"
                        y="-9"
                        width="18"
                        height="18"
                        rx="4"
                        fill={treat.tint}
                        stroke="var(--c-ink)"
                        strokeWidth="1.6"
                      />
                      <line x1="-5" y1="-2" x2="5" y2="-2" stroke="var(--c-ink)" strokeWidth="1.3" opacity="0.55" />
                    </>
                  )}
                </g>
              </g>
            );
          })}
        </g>

        {/* Front lower box wall */}
        <rect
          x="36"
          y="54"
          width="108"
          height="52"
          rx="7"
          fill="var(--c-butter)"
          stroke="var(--c-ink)"
          strokeWidth="2"
        />

        {/* Folding top box flaps */}
        <path
          data-gift-flap="left"
          d="M36 36 C36 33 38 32 42 32 L90 32 L90 60 L36 60 Z"
          fill="var(--c-cream)"
          stroke="var(--c-ink)"
          strokeWidth="2"
        />
        <path
          data-gift-flap="right"
          d="M144 36 C144 33 142 32 138 32 L90 32 L90 60 L144 60 Z"
          fill="var(--c-cream)"
          stroke="var(--c-ink)"
          strokeWidth="2"
        />

        {/* Gift ribbon cross */}
        <rect data-gift-ribbon-h x="36" y="63" width="108" height="10" fill="var(--c-accent)" opacity="0.92" />
        <rect data-gift-ribbon-v x="85" y="32" width="10" height="74" fill="var(--c-accent)" opacity="0.92" />

        {/* Ribbon bow at top edge */}
        <g transform="translate(90, 30)">
          <g data-gift-bow>
            <path
              d="M0 2 C-12 -12 -22 -4 -14 4 C-8 9 -2 5 0 2 Z"
              fill="var(--c-accent)"
              stroke="var(--c-ink)"
              strokeWidth="1.5"
            />
            <path
              d="M0 2 C12 -12 22 -4 14 4 C8 9 2 5 0 2 Z"
              fill="var(--c-accent)"
              stroke="var(--c-ink)"
              strokeWidth="1.5"
            />
            <circle r="4" fill="var(--c-accent)" stroke="var(--c-ink)" strokeWidth="1.5" />
          </g>
        </g>

        {/* Celebratory seal burst ring */}
        <circle
          data-gift-burst
          cx="90"
          cy="68"
          r="22"
          fill="none"
          stroke="var(--c-accent)"
          strokeWidth="2"
          strokeDasharray="4 4"
        />

        {/* Monogram stamp seal */}
        <g transform="translate(90, 68)">
          <g data-gift-seal>
            <circle r="17" fill="var(--c-cream)" stroke="var(--c-ink)" strokeWidth="2" />
            <circle
              r="13.5"
              fill="none"
              stroke="var(--c-accent)"
              strokeWidth="1.2"
              strokeDasharray="2.5 2"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fill="var(--c-ink)"
              fontSize="10.5"
              fontWeight="700"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {monogram}
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
