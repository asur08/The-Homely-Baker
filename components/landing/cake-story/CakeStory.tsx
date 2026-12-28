'use client';

import { useRef, useState } from 'react';
import { ensureGsapRegistered, gsap, useGSAP } from '@/lib/anim/gsap';
import { CakeArt } from '@/components/landing/cake-story/CakeArt';
import { OrderTicket } from '@/components/landing/cake-story/OrderTicket';
import { beadsLit, type Lit } from '@/components/landing/cake-story/steps';

const LABEL = 'A chocolate truffle cake being made while its order moves from new to handed over';
/** Motion only plays where it is allowed and the screen is tall enough to watch it. */
const MOTION = '(prefers-reduced-motion: no-preference) and (min-height: 600px)';

/**
 * The hero's cake story (see docs/superpowers/specs/2026-12-28-hero-cake-story-design.md).
 *
 * On load a whisk stirs a bowl of batter. Scrolling plays one GSAP timeline forward: the batter
 * pours into a tin, bakes in the oven, comes out onto a stand, gets ganache, toppings and a box,
 * while the order ticket beside it lights up New, Confirmed, Baking, Ready, Handed over.
 *
 * Laptops (1024px and wider): the timeline follows the hero's track (`[data-hero-track]`), which gets
 * extra scroll room while the story plays (`data-playing`) and keeps the hero on screen with CSS
 * `sticky` (never GSAP pinning). Phones: no holding; it plays while the picture
 * crosses the screen. Without JavaScript, with reduced motion or on a screen under 600px tall it is
 * the finished still: the boxed cake and all five beads lit.
 */
export function CakeStory() {
  const rootRef = useRef<HTMLElement>(null);
  const [lit, setLit] = useState<Lit>(5);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root || !ensureGsapRegistered()) return;
      const part = (name: string) => root.querySelector(`[data-part="${name}"]`);
      const bit = (name: string) => root.querySelector(`[data-bit="${name}"]`);
      const bits = (name: string) => root.querySelectorAll(`[data-bit="${name}"]`);

      const mm = gsap.matchMedia();
      mm.add({ wide: `${MOTION} and (min-width: 1024px)`, narrow: `${MOTION} and (max-width: 1023px)` }, (ctx) => {
        const track = root.closest<HTMLElement>('[data-hero-track]');
        const wide = Boolean(ctx.conditions?.wide) && track !== null;
        const trigger = wide ? track : root;
        // Room to scroll while the hero holds still (see `.bk-hero-track` in globals.css).
        if (wide) track.setAttribute('data-playing', '');

        // The idle stir runs only at the very start, while the picture is on screen in a visible tab.
        let progress = 0;
        let onScreen = true;
        let shown: Lit | 0 = 0;
        const syncIdle = () => {
          const idle = progress < 0.01 && onScreen && document.visibilityState === 'visible';
          root.toggleAttribute('data-idle', idle);
        };
        const io =
          typeof IntersectionObserver === 'undefined'
            ? null
            : new IntersectionObserver(([entry]) => {
                onScreen = entry.isIntersecting;
                syncIdle();
              });
        io?.observe(root);
        document.addEventListener('visibilitychange', syncIdle);

        // GSAP turns SVG parts round their top-left corner unless told otherwise: give each its pivot.
        for (const [name, origin] of [
          ['bowl', '50% 50%'],
          ['whisk', '30% 85%'],
          ['tin', '50% 50%'],
          ['batter-stream', '50% 0%'],
          ['oven', '50% 50%'],
          ['stand', '50% 100%'],
          ['sponge', '50% 100%'],
          ['jug', '50% 50%'],
          ['drips', '50% 0%'],
          ['topper', '50% 100%'],
          ['box', '50% 100%'],
          ['ribbon', '50% 100%'],
          ['burst', '50% 50%'],
        ] as const)
          gsap.set(part(name), { transformOrigin: origin });
        for (const [name, origin] of [
          ['tin-batter', '50% 100%'],
          ['tin-dome', '50% 100%'],
          ['ding', '50% 100%'],
          ['ganache-stream', '50% 0%'],
          ['ganache-top', '50% 50%'],
        ] as const)
          gsap.set(bit(name), { transformOrigin: origin });

        // Rewind the picture to the bowl.
        gsap.set([part('bowl'), part('whisk')], { opacity: 1 });
        gsap.set(part('tin'), { opacity: 0, y: 40 });
        gsap.set(bit('tin-batter'), { scaleY: 0 });
        gsap.set(bit('tin-dome'), { opacity: 0, scaleY: 0 });
        gsap.set(part('batter-stream'), { opacity: 0, scaleY: 0 });
        gsap.set(part('oven'), { opacity: 0, x: 260 });
        gsap.set(part('oven-glow'), { opacity: 0 });
        gsap.set(bit('ding'), { opacity: 0, scale: 0.4 });
        gsap.set(part('stand'), { opacity: 0, y: 70 });
        gsap.set(part('sponge'), { opacity: 0, y: -90 });
        gsap.set(part('jug'), { opacity: 0, x: 90, y: -50 });
        gsap.set(bit('ganache-stream'), { opacity: 0, scaleY: 0 });
        gsap.set(bit('ganache-top'), { opacity: 0, scale: 0.15 });
        gsap.set(part('drips'), { opacity: 0, scaleY: 0 });
        gsap.set(bits('topping'), { opacity: 0, y: -130 });
        gsap.set(part('topper'), { opacity: 0, y: -90 });
        gsap.set(part('box'), { opacity: 0, y: -360 });
        gsap.set(part('ribbon'), { opacity: 0, scale: 0.2 });
        gsap.set(part('burst'), { opacity: 0, scale: 0.4 });

        const tl = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: {
            trigger,
            start: wide ? 'top 72px' : 'top 66%',
            end: wide ? () => `+=${window.innerHeight * 1.6}` : 'center 45%',
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              progress = self.progress;
              const next = beadsLit(self.progress);
              if (next !== shown) {
                shown = next;
                setLit(next);
              }
              syncIdle();
            },
          },
        });

        // Pour (0 to 0.2): the whisk lifts out, a tin slides in, the bowl tips and pours.
        tl.to(part('whisk'), { x: 50, y: -70, rotate: 25, opacity: 0, duration: 0.05 }, 0)
          .to(part('tin'), { opacity: 1, y: 0, duration: 0.04, ease: 'back.out(1.6)' }, 0.02)
          .to(part('bowl'), { x: -40, y: -90, rotate: 50, duration: 0.06 }, 0.04)
          .to(part('batter-stream'), { opacity: 1, scaleY: 1, duration: 0.03, ease: 'none' }, 0.085)
          .to(bit('tin-batter'), { scaleY: 1, duration: 0.07, ease: 'none' }, 0.095)
          .to(part('batter-stream'), { opacity: 0, duration: 0.015 }, 0.16)
          .to(part('bowl'), { x: -300, opacity: 0, duration: 0.04, ease: 'power2.in' }, 0.165)
          // Bake (0.2 to 0.45): the oven rolls in round the tin, glows, the sponge rises, ding.
          .to(part('oven'), { opacity: 1, x: 0, duration: 0.06, ease: 'back.out(1.2)' }, 0.2)
          .to(part('tin'), { y: -22, scale: 0.9, duration: 0.05 }, 0.21)
          .to(part('oven-glow'), { opacity: 1, duration: 0.04 }, 0.27)
          .to(bit('tin-dome'), { opacity: 1, scaleY: 1, duration: 0.1, ease: 'power1.out' }, 0.28)
          .to(bit('ding'), { opacity: 1, scale: 1, duration: 0.02, ease: 'back.out(3)' }, 0.38)
          .to([part('oven-glow'), part('tin')], { opacity: 0, duration: 0.02 }, 0.41)
          .to(part('oven'), { x: 300, opacity: 0, duration: 0.04, ease: 'power2.in' }, 0.41)
          .to(part('stand'), { opacity: 1, y: 0, duration: 0.03, ease: 'back.out(1.4)' }, 0.41)
          .to(part('sponge'), { opacity: 1, y: 0, duration: 0.035, ease: 'bounce.out' }, 0.425)
          // Ganache (0.45 to 0.7): the jug comes in, tips, pours; the ganache spreads and drips.
          .to(part('jug'), { opacity: 1, x: 0, y: 0, duration: 0.04 }, 0.46)
          .to(part('jug'), { rotate: -50, duration: 0.04 }, 0.5)
          .to(bit('ganache-stream'), { opacity: 1, scaleY: 1, duration: 0.025, ease: 'none' }, 0.535)
          .to(bit('ganache-top'), { opacity: 1, scale: 1, duration: 0.07, ease: 'power1.out' }, 0.55)
          .to(part('drips'), { opacity: 1, scaleY: 1, duration: 0.06, ease: 'power1.in' }, 0.6)
          .to(bit('ganache-stream'), { opacity: 0, duration: 0.015 }, 0.625)
          .to(part('jug'), { rotate: 0, x: 120, opacity: 0, duration: 0.05 }, 0.635)
          // Toppings (0.7 to 0.9): berries, curls, sprinkles and a cherry drop on, then the topper.
          .to(bits('topping'), { opacity: 1, y: 0, duration: 0.03, ease: 'bounce.out', stagger: 0.016 }, 0.7)
          .to(part('topper'), { opacity: 1, y: 0, duration: 0.035, ease: 'back.out(1.8)' }, 0.845)
          // Box (0.9 to 1): the box drops over it, the bow pops, sprinkles burst.
          .to(part('box'), { opacity: 1, y: 0, duration: 0.045, ease: 'bounce.out' }, 0.9)
          .to(part('ribbon'), { opacity: 1, scale: 1, duration: 0.02, ease: 'back.out(3)' }, 0.945)
          .to(part('burst'), { opacity: 1, scale: 1.15, duration: 0.015, ease: 'power2.out' }, 0.955)
          .to(part('burst'), { opacity: 0, duration: 0.015 }, 0.985);

        const start = beadsLit(tl.scrollTrigger?.progress ?? 0);
        shown = start;
        setLit(start);
        syncIdle();

        return () => {
          io?.disconnect();
          document.removeEventListener('visibilitychange', syncIdle);
          root.removeAttribute('data-idle');
          track?.removeAttribute('data-playing');
          setLit(5);
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <figure ref={rootRef} role="img" aria-label={LABEL} className="bk-cake relative m-0 mx-auto w-full max-w-[420px]">
      <div
        aria-hidden="true"
        className="bk-glow absolute top-4 left-1/2 aspect-square w-[440px] max-w-[110%] -translate-x-1/2 rounded-full"
      />
      <CakeArt className="relative w-full" />
      <div className="relative -mt-10 flex justify-end sm:-mr-8">
        <OrderTicket lit={lit} />
      </div>
    </figure>
  );
}
