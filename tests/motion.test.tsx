// @vitest-environment jsdom
// Premium motion: per-design feel, "added" bounces, photo fade-in and page fade-in.
import { readFileSync } from 'node:fs';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { MOTION_FEELS, motionStyle } from '@/lib/motion';
import { THEME_DESIGNS, THEME_IDS, themeStyle } from '@/lib/themes';
import { endTrayFlight, startTrayFlight, useBump } from '@/lib/anim/use-bump';
import { markIfLoaded, PHOTO_FADE_SCRIPT } from '@/lib/anim/photo-fade';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { PageEnter } from '@/components/site/PageEnter';
import { ThemePicker } from '@/components/themes/ThemePicker';
import { Header } from '@/components/site/Header';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';

vi.mock('next/navigation', () => ({
  usePathname: () => '/s/eroor-demo',
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(cleanup);

describe('motion feel per design', () => {
  it('is calm for formal designs and bouncier for playful ones', () => {
    const formal = MOTION_FEELS.formal;
    const semi = MOTION_FEELS['semi-formal'];
    const playful = MOTION_FEELS.playful;
    expect(formal.press).toBeGreaterThan(semi.press);
    expect(semi.press).toBeGreaterThan(playful.press);
    expect(formal.popScale).toBeLessThan(semi.popScale);
    expect(semi.popScale).toBeLessThan(playful.popScale);
    expect(formal.durationMs).toBeLessThan(playful.durationMs);
    // Formal never overshoots; playful does gently.
    expect(formal.popEase).toBe(formal.ease);
    expect(playful.popEase).toMatch(/1\.[6-9]/);
    expect(playful.press).toBe(0.93);
    expect(playful.popScale).toBe(1.2);
  });

  it('keeps every move short enough to feel instant on a phone', () => {
    for (const feel of Object.values(MOTION_FEELS)) {
      expect(feel.durationMs).toBeLessThanOrEqual(320);
      expect(feel.press).toBeGreaterThanOrEqual(0.9);
    }
  });

  it('puts the motion variables of its mood on every shop design', () => {
    for (const id of THEME_IDS) {
      const design = THEME_DESIGNS[id];
      const style = themeStyle(design) as Record<string, string>;
      const expected = motionStyle(design.mood);
      for (const [key, value] of Object.entries(expected)) {
        expect(style[key], `${id} ${key}`).toBe(value);
      }
    }
    expect((themeStyle(THEME_DESIGNS.maison) as Record<string, string>)['--motion-press']).toBe('0.985');
    expect((themeStyle(THEME_DESIGNS.candy) as Record<string, string>)['--motion-press']).toBe('0.93');
    expect((themeStyle(THEME_DESIGNS.sunday) as Record<string, string>)['--border-card']).toBe('2px');
    expect((themeStyle(THEME_DESIGNS.roastery) as Record<string, string>)['--border-card']).toBe('0px');
  });
});

describe('useBump', () => {
  it('counts only increases after the start, and none while not ready', () => {
    const { result, rerender } = renderHook(({ v, ready }) => useBump(v, ready), {
      initialProps: { v: 2, ready: false },
    });
    expect(result.current).toBe(0);
    rerender({ v: 5, ready: true }); // the saved tray appearing: not a bounce
    expect(result.current).toBe(0);
    rerender({ v: 6, ready: true });
    expect(result.current).toBe(1);
    rerender({ v: 4, ready: true }); // going down never bounces
    expect(result.current).toBe(1);
    rerender({ v: 5, ready: true });
    expect(result.current).toBe(2);
  });

  it('lets a flying item do the bounce on landing when asked', () => {
    const { result, rerender } = renderHook(({ v }) => useBump(v, true, true), { initialProps: { v: 0 } });
    startTrayFlight();
    rerender({ v: 1 });
    expect(result.current).toBe(0);
    endTrayFlight();
    rerender({ v: 2 });
    expect(result.current).toBe(1);
  });
});

describe('photo fade-in', () => {
  it('marks the page, then each photo as it loads or fails', () => {
    document.documentElement.removeAttribute('data-motion');
    new Function(PHOTO_FADE_SCRIPT)();
    expect(document.documentElement.hasAttribute('data-motion')).toBe(true);

    const { container } = render(
      <ProductVisual name="Plum cake" shape="round" bg="#eee" image="/cake.png" />,
    );
    const img = container.querySelector('img')!;
    expect(img.hasAttribute('data-fade')).toBe(true);
    expect(img.hasAttribute('data-loaded')).toBe(false);
    act(() => {
      img.dispatchEvent(new Event('load'));
    });
    expect(img.hasAttribute('data-loaded')).toBe(true);

    const other = document.createElement('img');
    other.setAttribute('data-fade', '');
    document.body.appendChild(other);
    other.dispatchEvent(new Event('error'));
    expect(other.hasAttribute('data-loaded')).toBe(true);
    other.remove();
  });

  it('marks a photo that was already loaded before it reached the page', () => {
    const img = document.createElement('img');
    Object.defineProperty(img, 'complete', { value: true });
    markIfLoaded(img);
    expect(img.hasAttribute('data-loaded')).toBe(true);
    markIfLoaded(null);
  });
});

describe('page fade-in', () => {
  it('shows the first page at once and fades in the pages after it', () => {
    const first = render(<PageEnter>first</PageEnter>);
    expect(first.getByTestId('page-enter').className).toBe('');
    first.unmount();
    const next = render(<PageEnter>next</PageEnter>);
    expect(next.getByTestId('page-enter').className).toContain('motion-page');
  });
});

describe('design picker', () => {
  it('gives each card its own motion feel and bounces the one just picked', () => {
    let value: 'verbena' | 'candy' = 'verbena';
    const { container, rerender } = render(<ThemePicker value={value} onChange={(id) => (value = id as 'candy')} />);
    const labels = Array.from(container.querySelectorAll('label'));
    expect(labels.some((l) => l.className.includes('motion-pop-soft'))).toBe(false);
    const candy = container.querySelector<HTMLInputElement>('input[value="candy"]')!;
    expect(candy.closest('label')!.style.getPropertyValue('--motion-press')).toBe('0.93');
    act(() => candy.click());
    rerender(<ThemePicker value={value} onChange={() => {}} />);
    expect(candy.closest('label')!.className).toContain('motion-pop-soft');
  });
});

describe('chrome header and reduced-motion physics', () => {
  it('marks floating header with data-open when mobile navigation expands', () => {
    const { container } = render(<Header shop={eroorConfig} />);
    const header = container.querySelector('header')!;
    expect(header.hasAttribute('data-open')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    expect(header.getAttribute('data-open')).toBe('true');
  });

  it('guards chrome hover/active transforms behind prefers-reduced-motion: no-preference and preserves candy press', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    expect(css).toContain(".theme-header[data-open='true']");
    expect(css).toContain("[data-theme] .theme-cta:not(:disabled):active");
    const hoverMatch = css.match(/@media \(prefers-reduced-motion: no-preference\)[\s\S]*?\[data-chrome='poster'\] \.theme-card:hover/);
    expect(hoverMatch).not.toBeNull();
  });
});
