'use client';

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import Link, { type LinkProps } from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { EASE_POP, EASE_TRANSITION, ensureGsapRegistered, gsap } from '@/lib/anim/gsap';
import { usePrefersReducedMotion } from '@/lib/anim/reduced-motion';

interface PageTransitionContextValue {
  navigate: (href: string) => void;
}

const PageTransitionContext = createContext<PageTransitionContextValue | null>(null);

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
  const leftFlapRef = useRef<HTMLDivElement>(null);
  const rightFlapRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLDivElement>(null);
  const leftHalfRef = useRef<HTMLDivElement>(null);
  const rightHalfRef = useRef<HTMLDivElement>(null);

  const navigate = useCallback(
    (href: string) => {
      if (href === pathname) return;
      if (mode !== 'box' || reduced || busyRef.current || !ensureGsapRegistered()) {
        router.push(href);
        return;
      }
      busyRef.current = true;
      setActive(true);

      requestAnimationFrame(() => {
        const left = leftFlapRef.current;
        const right = rightFlapRef.current;
        const seal = sealRef.current;
        const leftHalf = leftHalfRef.current;
        const rightHalf = rightHalfRef.current;
        if (!left || !right || !seal || !leftHalf || !rightHalf) {
          busyRef.current = false;
          setActive(false);
          router.push(href);
          return;
        }

        gsap.set([leftHalf, rightHalf], { autoAlpha: 0 });
        gsap.set(seal, { autoAlpha: 0, scale: 1.45, rotation: -18 });
        gsap.set(left, { rotationY: -102, transformOrigin: 'left center' });
        gsap.set(right, { rotationY: 102, transformOrigin: 'right center' });

        const tl = gsap.timeline({
          onComplete: () => {
            busyRef.current = false;
            setActive(false);
          },
        });

        tl.to([left, right], {
          rotationY: 0,
          duration: 0.48,
          ease: EASE_TRANSITION,
        })
          .to(seal, {
            autoAlpha: 1,
            scale: 1,
            rotation: 0,
            duration: 0.24,
            ease: EASE_POP,
          })
          .add(() => {
            router.push(href);
          })
          .to({}, { duration: 0.26 })
          .set(seal, { autoAlpha: 0 })
          .set([leftHalf, rightHalf], { autoAlpha: 1 })
          .to(left, {
            rotationY: -104,
            duration: 0.45,
            ease: EASE_TRANSITION,
          })
          .to(
            right,
            {
              rotationY: 104,
              duration: 0.45,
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
            className="relative h-full w-1/2 border-r border-[#3B2118]/50 bg-gradient-to-r from-[#5A372B] to-[#6E4836] shadow-2xl"
          >
            <div className="mx-auto mt-3 h-4 w-16 rounded-b-xl bg-[#3D231A]/75" />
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
            className="relative h-full w-1/2 border-l border-[#3B2118]/50 bg-gradient-to-l from-[#5A372B] to-[#6E4836] shadow-2xl"
          >
            <div className="mx-auto mt-3 h-4 w-16 rounded-b-xl bg-[#3D231A]/75" />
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

interface TransitionLinkProps extends Omit<LinkProps, 'href'> {
  href: string;
  children: ReactNode;
  className?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Link that triggers the shop's box-fold transition on internal client navigation.
 */
export function TransitionLink({
  href,
  children,
  className,
  onClick,
  ...rest
}: TransitionLinkProps) {
  const ctx = useContext(PageTransitionContext);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      !ctx ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !href.startsWith('/')
    ) {
      return;
    }
    event.preventDefault();
    ctx.navigate(href);
  };

  return (
    <Link href={href} onClick={handleClick} className={className} {...rest}>
      {children}
    </Link>
  );
}
