// @vitest-environment jsdom
// UX audit, round 2 ("make ordering effortless"): the cake sample, a simpler box, a basket review,
// a checkout button that never hides, and a form that helps.
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { getTrayApi } from '@/lib/tray-store';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { Header } from '@/components/site/Header';
import { MenuClient } from '@/components/menu/MenuClient';
import { StepWho } from '@/components/checkout/StepWho';
import { EMPTY_REMINDER } from '@/components/checkout/ReminderFields';
import { ToastStack, pushToast, useToastStore } from '@/components/ui/ToastStack';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  usePathname: () => '/s/eroor-demo/menu',
}));

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const active = products.filter((p) => p.active);

beforeEach(() => {
  window.localStorage.clear();
  getTrayApi('eroor-demo').clearTray();
  useToastStore.setState({ toasts: [] });
});
afterEach(() => {
  cleanup();
  document.body.style.overflow = '';
});

function renderMenu(extra: Partial<React.ComponentProps<typeof MenuClient>> = {}) {
  return render(
    <>
      <Header shop={config} />
      <MenuClient shop={config} products={active} {...extra} />
      <ToastStack />
    </>,
  );
}

const macaronCard = () => screen.getByRole('heading', { name: 'Pistachio & Rose Macaron' }).closest('article')!;

describe('C3: the sample link opens a celebration cake', () => {
  it('points the landing page at the cake, with its options open', async () => {
    const { default: PlatformPage } = await import('@/app/(platform)/page');
    render(<PlatformPage />);
    const link = screen.getAllByRole('link', { name: /sample order page/i })[0];
    expect(link.getAttribute('href')).toBe('/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake');
  });

  it('opens the cake straight away, with weight, flavour and the message on the cake', () => {
    renderMenu({ initialCategory: 'cakes', initialProduct: 'signature-celebration-cake' });
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getByText('Signature Celebration Cake')).toBeTruthy();
    expect(within(sheet).getByLabelText(/Message on cake plaque/i)).toBeTruthy();
  });
});

describe('C4 and O2–O7: a simpler box', () => {
  it('says up front that treats come in boxes, and shows per-piece price on the card', () => {
    renderMenu();
    expect(within(macaronCard()).getByText(/Boxes of 4, 6 or 12/)).toBeTruthy();
    expect(within(macaronCard()).getByText('₹130')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Build a box/i }));
    expect(screen.getByTestId('box-builder').textContent).toMatch(/Sold in boxes of 4, 6 or 12/);
  });

  it('gives the right instructions on every screen size', () => {
    renderMenu();
    expect(document.body.textContent).not.toMatch(/on the left and tap treats on the right/);
    expect(document.body.textContent).toMatch(/Tap any bake to add it to your basket, or build a custom box\./);
  });

  it('keeps the header and the bottom bar counting the same thing', async () => {
    renderMenu();
    fireEvent.click(within(macaronCard()).getByRole('button', { name: 'Add to box' }));
    await waitFor(() => expect(screen.getByLabelText('View basket (1 item)')).toBeTruthy());
    const bar = screen.getByTestId('mobile-tray-bar');
    expect(bar.textContent).toMatch(/Box: 1 of 4/);
    expect(bar.textContent).toMatch(/₹130/);
    expect(bar.textContent).not.toMatch(/0 items/);
  });

  it('turns the card button into a counter once the treat is in the box', () => {
    renderMenu();
    fireEvent.click(within(macaronCard()).getByRole('button', { name: 'Add to box' }));
    fireEvent.click(within(macaronCard()).getByRole('button', { name: 'Add one more Pistachio & Rose Macaron' }));
    expect(within(macaronCard()).getByTestId('box-count').textContent).toBe('2');
    fireEvent.click(within(macaronCard()).getByRole('button', { name: 'Take one Pistachio & Rose Macaron out' }));
    expect(within(macaronCard()).getByTestId('box-count').textContent).toBe('1');
  });

  it('keeps "Add box" tappable and says how many more to pick', async () => {
    renderMenu();
    fireEvent.click(within(macaronCard()).getByRole('button', { name: 'Add to box' }));
    const add = within(screen.getByTestId('box-builder')).getByRole('button', { name: /Add box to basket/ });
    expect((add as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(add);
    await waitFor(() => expect(useToastStore.getState().toasts[0]?.message).toBe('Pick 3 more to fill your box'));
    expect(getTrayApi('eroor-demo').lines).toHaveLength(0);
  });

  it('lists every flavour with no inner scroll, one tap adds one', () => {
    renderMenu();
    fireEvent.click(screen.getByRole('button', { name: /Build a box/i }));
    const builder = screen.getByTestId('box-builder');
    const list = within(builder).getByTestId('quick-pick');
    expect(list.className).not.toMatch(/overflow-y-auto|max-h-/);
    fireEvent.click(within(list).getByRole('button', { name: /Add one Pistachio & Rose Macaron/ }));
    expect(getTrayApi('eroor-demo').openBox?.slots.filter(Boolean)).toHaveLength(1);
  });

  it('shows one message at a time instead of a stack', () => {
    render(<ToastStack />);
    act(() => {
      pushToast('Box: 1 of 4');
      pushToast('Box: 2 of 4');
      pushToast('Box: 3 of 4');
    });
    expect(screen.queryByText('Box: 1 of 4')).toBeNull();
    expect(screen.getByText('Box: 3 of 4')).toBeTruthy();
  });

  it('calls it a basket everywhere', () => {
    renderMenu();
    fireEvent.click(within(macaronCard()).getByRole('button', { name: 'Add to box' }));
    expect(document.body.textContent).not.toMatch(/\btray\b/i);
  });
});

describe('O1: a shorter top of the menu', () => {
  it('puts categories in one sideways row and occasions behind a Filter button', () => {
    renderMenu();
    const row = screen.getByRole('group', { name: 'Menu categories' });
    expect(row.className).toMatch(/overflow-x-auto/);
    expect(row.className).not.toMatch(/flex-wrap/);
    expect(screen.queryByRole('button', { name: 'Birthday' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Filter/ }));
    expect(screen.getByRole('button', { name: 'Birthday' })).toBeTruthy();
  });
});

describe('O8: the bottom bar opens a basket review first', () => {
  it('shows the items before checkout', async () => {
    const roll = active.find((p) => p.id === 'wheat-cinnamon-rolls-4')!;
    getTrayApi('eroor-demo').addSimple(roll);
    renderMenu();
    const bar = await screen.findByTestId('mobile-tray-bar');
    fireEvent.click(within(bar).getByRole('button', { name: 'Check out' }));
    const review = await screen.findByRole('dialog', { name: 'Your basket' });
    expect(within(review).getByText(roll.name)).toBeTruthy();
    fireEvent.click(within(review).getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('dialog', { name: /Pickup or delivery|How/i })).toBeTruthy();
  });
});

describe('C5 and O9: the checkout sheet', () => {
  async function openCheckout() {
    const roll = active.find((p) => p.id === 'wheat-cinnamon-rolls-4')!;
    getTrayApi('eroor-demo').addSimple(roll);
    renderMenu();
    const panel = await screen.findByTestId('tray-panel');
    await waitFor(() =>
      expect((within(panel).getByRole('button', { name: 'Check out' }) as HTMLButtonElement).disabled).toBe(false),
    );
    fireEvent.click(within(panel).getByRole('button', { name: 'Check out' }));
  }

  it('locks the page behind it and pins Continue to the bottom', async () => {
    await openCheckout();
    expect(document.body.style.overflow).toBe('hidden');
    const actions = screen.getByTestId('sheet-actions');
    expect(actions.className).toMatch(/sticky/);
    expect(actions.className).toMatch(/bottom-0/);
  });

  it('says the exact pickup address comes after confirming', async () => {
    await openCheckout();
    expect(screen.getByText(/Exact address and map link after the baker confirms/)).toBeTruthy();
  });
});

describe('O10 and O11: a form that helps', () => {
  function renderWho() {
    return render(
      <StepWho
        shopName="Eroor Crumb & Whisk"
        values={{ customerName: '', whatsapp: '', instagram: '', note: '', reminder: EMPTY_REMINDER }}
        onChange={() => {}}
        onBack={() => {}}
        onNext={() => {}}
      />,
    );
  }

  it('lets the phone fill in name and number', () => {
    renderWho();
    expect(screen.getByLabelText('Your name').getAttribute('autocomplete')).toBe('name');
    expect(screen.getByLabelText('WhatsApp number').getAttribute('autocomplete')).toBe('tel-national');
  });

  it('marks the wrong boxes, links the message, and moves to the first one', () => {
    renderWho();
    fireEvent.click(screen.getByRole('button', { name: 'Review order' }));
    const name = screen.getByLabelText('Your name');
    expect(name.getAttribute('aria-invalid')).toBe('true');
    const errorId = name.getAttribute('aria-describedby')!;
    expect(document.getElementById(errorId)?.textContent).toBeTruthy();
    expect(name.className).toMatch(/border-accent/);
    expect(document.activeElement).toBe(name);
  });
});

describe('O9: the baker sends the map and the advance', () => {
  it('puts the pickup address, a map link and the advance in the message to the customer', async () => {
    const { buildWhatsAppCustomerOrderUrl } = await import('@/lib/whatsapp');
    const url = buildWhatsAppCustomerOrderUrl(
      config,
      {
        id: '1',
        shopSlug: config.slug,
        code: 'ED-4F88',
        accessToken: 'tok',
        status: 'confirmed',
        paymentStatus: 'unpaid',
        paidPaise: 0,
        depositPaise: 70000,
        customerName: 'Meera',
        whatsapp: '9876543210',
        method: 'pickup',
        fulfilDate: '2026-12-20',
        slotId: null,
        lines: [],
        subtotalPaise: 140000,
        deliveryPaise: 0,
        totalPaise: 140000,
        source: 'site',
        createdAt: '2026-12-11T00:00:00.000Z',
        statusChangedAt: '2026-12-11T00:00:00.000Z',
      },
      'https://cakes.example.com',
    );
    const text = decodeURIComponent(new URL(url).searchParams.get('text') ?? '');
    expect(text).toContain(config.address);
    expect(text).toContain(config.mapsUrl);
    expect(text).toMatch(/Advance to pay: ₹700/);
  });
});
