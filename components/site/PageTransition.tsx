'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { EASE_POP, EASE_TRANSITION, ensureGsapRegistered, gsap } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';
import { PageTransitionContext, TransitionLink } from '@/components/site/PageTransitionLink';

export { TransitionLink };

interface PageTransitionProviderProps {
  mode: 'box' | 'fade';
  monogram: string;
  children: ReactNode;
}

/**
 * Provides 3D kraft box-fold page transitions across internal storefront routes.
 */
export function PageTransitionProvider({
  mode,
  monogram,
  children,
}: PageTransitionProviderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(false);
  const busyRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const leftFlapRef = useRef<HTMLDivElement>(null);
  const rightFlapRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLDivElement>(null);
  const leftHalfRef = useRef<HTMLDivElement>(null);
  const rightHalfRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      tlRef.current?.kill();
      tlRef.current = null;
      busyRef.current = false;
    };
  }, []);

  const navigate = useCallback(
    (href: string) => {
      if (href === pathname) return;
      if (mode !== 'box' || reduced || busyRef.current || !ensureGsapRegistered()) {
        router.push(href);
        return;
      }
      busyRef.current = true;
      setActive(true);
      router.push(href);

      requestAnimationFrame(() => {
        const left = leftFlapRef.current;
        const right = rightFlapRef.current;
        const seal = sealRef.current;
        const leftHalf = leftHalfRef.current;
        const rightHalf = rightHalfRef.current;
        if (!left || !right || !seal || !leftHalf || !rightHalf) {
          busyRef.current = false;
          setActive(false);
          return;
        }

        gsap.set([leftHalf, rightHalf], { autoAlpha: 0 });
        gsap.set(seal, { autoAlpha: 0, scale: 1.35, rotation: -14 });
        gsap.set(left, { rotationY: -102, transformOrigin: 'left center' });
        gsap.set(right, { rotationY: 102, transformOrigin: 'right center' });

        tlRef.current?.kill();
        const tl = gsap.timeline({
          onComplete: () => {
            tlRef.current = null;
            busyRef.current = false;
            setActive(false);
          },
        });
        tlRef.current = tl;

        tl.to([left, right], {
          rotationY: 0,
          duration: 0.34,
          ease: EASE_TRANSITION,
        })
          .to(seal, {
            autoAlpha: 1,
            scale: 1,
            rotation: 0,
            duration: 0.16,
            ease: EASE_POP,
          })
          .set(seal, { autoAlpha: 0 })
          .set([leftHalf, rightHalf], { autoAlpha: 1 })
          .to(left, {
            rotationY: -104,
            duration: 0.34,
            ease: EASE_TRANSITION,
          })
          .to(
            right,
            {
              rotationY: 104,
              duration: 0.34,
              ease: EASE_TRANSITION,
            },
            '<',
          );
      });
    },
    [mode, pathname, reduced, router],
  );

  return (
    <PageTransitionContext.Provider value={{ navigate }}>
      {children}
      {active && (
        <div
          aria-hidden="true"
          style={{ perspective: '1600px' }}
          className="pointer-events-auto fixed inset-0 z-[90] flex overflow-hidden"
        >
          <div
            ref={leftFlapRef}
            className="relative h-full w-1/2 border-r border-ink/50 bg-gradient-to-r from-ink to-ink/85 shadow-2xl"
          >
            <div className="mx-auto mt-3 h-4 w-16 rounded-b-xl bg-accent/60" />
            <div
              ref={leftHalfRef}
              style={{ clipPath: 'inset(0 50% 0 0)' }}
              className="absolute top-1/2 right-0 flex h-24 w-24 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-ink/35 bg-primary text-ink shadow-md"
            >
              <span className="font-display text-lg font-extrabold">{monogram}</span>
            </div>
          </div>

          <div
            ref={rightFlapRef}
            className="relative h-full w-1/2 border-l border-ink/50 bg-gradient-to-l from-ink to-ink/85 shadow-2xl"
          >
            <div className="mx-auto mt-3 h-4 w-16 rounded-b-xl bg-accent/60" />
            <div
              ref={rightHalfRef}
              style={{ clipPath: 'inset(0 0 0 50%)' }}
              className="absolute top-1/2 left-0 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-ink/35 bg-primary text-ink shadow-md"
            >
              <span className="font-display text-lg font-extrabold">{monogram}</span>
            </div>
          </div>

          <div
            ref={sealRef}
            className="absolute top-1/2 left-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-ink/40 bg-primary text-ink shadow-xl"
          >
            <span className="font-display text-lg font-extrabold">{monogram}</span>
          </div>
        </div>
      )}
    </PageTransitionContext.Provider>
  );
}
