'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section';
  id?: string;
}

/**
 * Slides its content up gently the first time it comes into view. The page is drawn visible
 * first; only things still below the screen are hidden and then revealed, so nothing stays hidden
 * if scripts are slow. Off for Calm shops and for visitors who ask for less motion.
 */
export function Reveal({ children, className = '', as: Tag = 'div', id }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (el.closest('[data-motion="calm"]')) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already on screen
    el.dataset.reveal = 'pending';
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.reveal = 'in';
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref as never} id={id} className={`sm-reveal ${className}`}>
      {children}
    </Tag>
  );
}
