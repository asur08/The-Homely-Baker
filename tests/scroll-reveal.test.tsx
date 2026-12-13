// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ScrollRevealObserver } from '@/components/ui/ScrollRevealObserver';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-reveal-ready');
});

describe('ScrollRevealObserver', () => {
  it('marks intersecting .reveal elements as revealed', () => {
    let trigger: ((entries: Array<{ isIntersecting: boolean; target: Element }>) => void) | null = null;
    const disconnect = vi.fn();

    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: (entries: Array<{ isIntersecting: boolean; target: Element }>) => void) {
          trigger = cb;
        }
        observe() {}
        unobserve() {}
        disconnect = disconnect;
      },
    );
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));

    const { container } = render(
      <div>
        <ScrollRevealObserver />
        <div className="reveal">Hello</div>
      </div>,
    );

    const target = container.querySelector('.reveal')!;
    expect(target.hasAttribute('data-revealed')).toBe(false);
    expect(trigger).not.toBeNull();
    trigger!([{ isIntersecting: true, target }]);
    expect(target.getAttribute('data-revealed')).toBe('true');
  });

  it('reveals everything immediately when reduced motion is preferred', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));

    const { container } = render(
      <div>
        <ScrollRevealObserver />
        <div className="reveal">Hello</div>
      </div>,
    );

    expect(container.querySelector('.reveal')!.getAttribute('data-revealed')).toBe('true');
  });

  it('observes dynamically added .reveal elements after client navigation and cleans up on unmount', async () => {
    const observed: Element[] = [];
    let trigger: ((entries: Array<{ isIntersecting: boolean; target: Element }>) => void) | null = null;
    const disconnect = vi.fn();

    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: (entries: Array<{ isIntersecting: boolean; target: Element }>) => void) {
          trigger = cb;
        }
        observe(el: Element) {
          observed.push(el);
        }
        unobserve() {}
        disconnect = disconnect;
      },
    );
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));

    const { container, unmount } = render(
      <div>
        <ScrollRevealObserver />
        <div className="reveal">Initial</div>
      </div>,
    );

    const late = document.createElement('div');
    late.className = 'reveal';
    late.textContent = 'Navigated page card';
    container.firstElementChild!.appendChild(late);

    await new Promise((r) => setTimeout(r, 0));

    expect(observed).toContain(late);
    trigger!([{ isIntersecting: true, target: late }]);
    expect(late.getAttribute('data-revealed')).toBe('true');

    unmount();
    expect(document.documentElement.hasAttribute('data-reveal-ready')).toBe(false);
  });
});
