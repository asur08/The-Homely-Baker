// @vitest-environment jsdom
// Regression: with "reduce motion" switched on, the preloader started on the first render and
// then stayed on screen for ever ("001, preheating the oven"), hiding the whole shop.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { Preloader } from '@/components/site/Preloader';
import { config } from '@/tenants/eroor-demo/config';

describe('Preloader with reduced motion', () => {
  const original = window.matchMedia;
  afterEach(() => {
    cleanup();
    window.matchMedia = original;
    window.sessionStorage.clear();
  });

  it('never stays on screen', async () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as typeof window.matchMedia;
    const shop = { ...config, preloader: { enabled: true, bites: true } };
    const { container } = render(<Preloader shop={shop} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(container.textContent).not.toMatch(/preheating/i);
  });
});
