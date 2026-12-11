// @vitest-environment jsdom
// Design audit F1: the shop loading screen made every customer wait 2–3 seconds.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';

const pathname = { value: '/s/eroor-demo' };
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

import { Preloader, PRELOADER_MAX_MS, PRELOADER_MIN_MS } from '@/components/site/Preloader';
import { config as eroor } from '@/tenants/eroor-demo/config';
import { config as candy } from '@/tenants/candy-demo/config';

async function settle() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
}

describe('F1 shop loading screen', () => {
  afterEach(() => {
    cleanup();
    window.sessionStorage.clear();
    pathname.value = '/s/eroor-demo';
  });

  it('is off in both demo shops', () => {
    expect(eroor.preloader?.enabled).toBe(false);
    expect(candy.preloader?.enabled).toBe(false);
  });

  it('is capped at 400–800 ms when a shop turns it on', () => {
    expect(PRELOADER_MIN_MS).toBeLessThanOrEqual(400);
    expect(PRELOADER_MAX_MS).toBeLessThanOrEqual(800);
  });

  it('renders nothing when the shop has it off', async () => {
    const { container } = render(<Preloader shop={{ ...eroor, preloader: { enabled: false, bites: true } }} />);
    await settle();
    expect(container.innerHTML).toBe('');
  });

  it('renders nothing on an order-status page even when on', async () => {
    pathname.value = '/s/candy-demo/order/CD-1004';
    const { container } = render(<Preloader shop={{ ...candy, preloader: { enabled: true, bites: true } }} />);
    await settle();
    expect(container.innerHTML).toBe('');
  });

  it('renders nothing when the page has already finished loading', async () => {
    // jsdom reports document.readyState === 'complete' once set up.
    expect(document.readyState).toBe('complete');
    const { container } = render(<Preloader shop={{ ...eroor, preloader: { enabled: true, bites: true } }} />);
    await settle();
    expect(container.innerHTML).toBe('');
  });
});
