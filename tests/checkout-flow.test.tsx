// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import QRCode from 'qrcode';
import { formatInr } from '@/lib/format';
import { getOrderRepository } from '@/lib/repo';
import { getTrayApi } from '@/lib/tray-store';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { MenuClient } from '@/components/menu/MenuClient';
import OrderStatusPage from '@/app/s/[slug]/(site)/order/[code]/page';

const mockNotFound = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});

// The real map (Leaflet) needs a browser layout; a button that drops a pin near the demo shop stands in.
vi.mock('@/components/map/SpotPicker', () => ({
  KOCHI_CENTRE: { lat: 9.9816, lng: 76.2999 },
  SpotPicker: ({ onChange }: { onChange: (spot: { lat: number; lng: number }) => void }) => (
    <button type="button" onClick={() => onChange({ lat: 9.965, lng: 76.3305 })}>
      Drop test pin
    </button>
  ),
}));

vi.mock('next/navigation', () => ({
  notFound: () => mockNotFound(),
  usePathname: () => '/s/eroor-demo/menu',
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn(async () => 'data:image/png;base64,MOCK_QR_DATA'),
  },
}));

describe('3-step no-account checkout flow', () => {
  const simpleProduct = products.find((p) => p.id === 'wheat-cinnamon-rolls-4')!;

  beforeEach(() => {
    window.localStorage.clear();
    getTrayApi('eroor-demo').clearTray();
    mockNotFound.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('disables Delivery under minDeliveryOrderPaise with exact shortfall and closes on Escape', async () => {
    // 1x Cinnamon Rolls = ₹380 (38000 paise) < ₹500 minDeliveryOrderPaise (50000 paise)
    getTrayApi('eroor-demo').addSimple(simpleProduct);
    render(<MenuClient shop={config} products={products.filter((p) => p.active)} />);

    const trayPanel = screen.getByTestId('tray-panel');
    await waitFor(() => {
      const btn = within(trayPanel).getByRole('button', { name: 'Check out' }) as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
    });

    fireEvent.click(within(trayPanel).getByRole('button', { name: 'Check out' }));

    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('Step 1 of 3');

    const deliveryBtn = within(dialog).getByRole('button', { name: /Delivery/i }) as HTMLButtonElement;
    expect(deliveryBtn.disabled).toBe(true);
    // Exact shortfall: 50000 - 38000 = 12000 paise -> ₹120
    expect(dialog.textContent).toContain(formatInr(config.minDeliveryOrderPaise - simpleProduct.pricePaise));

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('blocks invalid WhatsApp on Step 2 and completes Step 3 saving order, clearing tray, and rendering ED-XXXX + wa.me link', async () => {
    // 2x Cinnamon Rolls = ₹760 (76000 paise) >= ₹500 minDeliveryOrderPaise
    getTrayApi('eroor-demo').setSimpleQty(simpleProduct.id, 2, simpleProduct.pricePaise);
    const repo = getOrderRepository();
    const createSpy = vi.spyOn(repo, 'createOrder');

    try {
      render(<MenuClient shop={config} products={products.filter((p) => p.active)} />);

      const trayPanel = screen.getByTestId('tray-panel');
      await waitFor(() => {
        const btn = within(trayPanel).getByRole('button', { name: 'Check out' }) as HTMLButtonElement;
        expect(btn.disabled).toBe(false);
      });

      fireEvent.click(within(trayPanel).getByRole('button', { name: 'Check out' }));

      const dialog = await screen.findByRole('dialog');
      expect(dialog.textContent).toContain('Step 1 of 3');

      // Delivery is enabled now; select Delivery, zone, and enter address
      const deliveryBtn = within(dialog).getByRole('button', { name: /Delivery/i }) as HTMLButtonElement;
      expect(deliveryBtn.disabled).toBe(false);
      fireEvent.click(deliveryBtn);

      fireEvent.change(within(dialog).getByLabelText(/Delivery address/i), {
        target: { value: '14 Palm Grove Lane, Eroor South' },
      });

      // No pin yet: the fee waits for one, and Continue says so.
      fireEvent.click(within(dialog).getByRole('button', { name: /Continue/i }));
      expect(dialog.textContent).toContain('mark your delivery address on the map');
      fireEvent.click(await within(dialog).findByRole('button', { name: 'Drop test pin' }));
      expect(within(dialog).getByTestId('delivery-quote').textContent).toContain('0.7 km');
      fireEvent.change(within(dialog).getByLabelText(/Pincode/i), { target: { value: '682306' } });

      fireEvent.click(within(dialog).getByRole('button', { name: /Continue/i }));

      await waitFor(() => {
        expect(dialog.textContent).toContain('Step 2 of 3');
      });

      // Enter valid name + invalid short WhatsApp
      fireEvent.change(within(dialog).getByLabelText(/Your name/i), {
        target: { value: 'Ananya Nair' },
      });
      fireEvent.change(within(dialog).getByLabelText(/WhatsApp number/i), {
        target: { value: '98765' },
      });

      fireEvent.click(within(dialog).getByRole('button', { name: /Review order/i }));

      // Remains on Step 2 with validation error
      expect(dialog.textContent).toContain('Step 2 of 3');
      expect(dialog.textContent).toMatch(/10-digit Indian mobile/i);

      // Fix WhatsApp with +91 prefix (should strip +91 and accept)
      fireEvent.change(within(dialog).getByLabelText(/WhatsApp number/i), {
        target: { value: '+91 9876543210' },
      });
      fireEvent.click(within(dialog).getByRole('button', { name: /Review order/i }));

      await waitFor(() => {
        expect(dialog.textContent).toContain('Step 3 of 3');
      });

      // Step 3 shows canonical subtotal (₹760), delivery fee (₹40 for the first band), and total (₹800)
      expect(dialog.textContent).toContain(formatInr(76000));
      expect(dialog.textContent).toContain(formatInr(4000));
      expect(dialog.textContent).toContain(formatInr(80000));

      fireEvent.click(within(dialog).getByRole('button', { name: /Place order/i }));

      await waitFor(() => {
        expect(createSpy).toHaveBeenCalledTimes(1);
      });

      // Wait for SuccessView
      await waitFor(() => {
        expect(dialog.textContent).toMatch(/ED-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}/);
      });

      // Tray was cleared
      expect(getTrayApi('eroor-demo').lines).toHaveLength(0);

      const savedOrders = await repo.listOrders('eroor-demo');
      expect(savedOrders).toHaveLength(1);
      const saved = savedOrders[0];
      expect(saved.whatsapp).toBe('9876543210');
      expect(saved.totalPaise).toBe(80000);

      const waLink = within(dialog).getByRole('link', { name: /Confirm on WhatsApp/i });
      expect(waLink.getAttribute('href')).toContain('https://wa.me/919000000001?text=');
      expect(decodeURIComponent(waLink.getAttribute('href')!)).toContain(saved.code);

      const trackLink = within(dialog).getByRole('link', { name: /Track & Pay via UPI/i });
      expect(trackLink.getAttribute('href')).toBe(`/s/eroor-demo/order/${saved.code}?k=${saved.accessToken}`);
    } finally {
      createSpy.mockRestore();
    }
  });

  it('disables Step 3 Place order if takingOrders becomes false', async () => {
    getTrayApi('eroor-demo').addSimple(simpleProduct);
    render(<MenuClient shop={config} products={products.filter((p) => p.active)} />);

    const trayPanel = screen.getByTestId('tray-panel');
    await waitFor(() => {
      expect((within(trayPanel).getByRole('button', { name: 'Check out' }) as HTMLButtonElement).disabled).toBe(false);
    });

    fireEvent.click(within(trayPanel).getByRole('button', { name: 'Check out' }));
    const dialog = await screen.findByRole('dialog');

    fireEvent.click(within(dialog).getByRole('button', { name: /Continue/i }));
    await waitFor(() => expect(dialog.textContent).toContain('Step 2 of 3'));

    fireEvent.change(within(dialog).getByLabelText(/Your name/i), { target: { value: 'Rohan Menon' } });
    fireEvent.change(within(dialog).getByLabelText(/WhatsApp number/i), { target: { value: '9876543210' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Review order/i }));
    await waitFor(() => expect(dialog.textContent).toContain('Step 3 of 3'));

    // Pause orders via repository while modal is open
    await getOrderRepository().setTakingOrders('eroor-demo', false);

    await waitFor(() => {
      const placeBtn = within(dialog).getByRole('button', { name: /Place order/i }) as HTMLButtonElement;
      expect(placeBtn.disabled).toBe(true);
      expect(dialog.textContent).toContain('paused');
    });
  });

  it('shows disabledReason on closed/lead-time dates and disables full slots on Step 1', async () => {
    // 24h lead-time cake disables today with "Needs 24h notice"
    const cakeProduct = products.find((p) => p.id === 'signature-celebration-cake')!;
    getTrayApi('eroor-demo').addOptionsLine(
      cakeProduct,
      { weight: '0.5', flavour: 'truffle', eggless: false },
      1,
    );

    // Pre-book morning slot to capacity (8 orders) on the earliest enabled date
    const { calculateEarliestDates } = await import('@/lib/lead-time');
    const lead = calculateEarliestDates({
      config,
      products,
      lines: getTrayApi('eroor-demo').lines,
    });
    const targetDate = lead.earliestDate!;
    const repo = getOrderRepository();
    for (let i = 0; i < config.slots[0].capacity!; i++) {
      await repo.createOrder('eroor-demo', {
        customerName: `Guest ${i}`,
        whatsapp: '9847000001',
        method: 'pickup',
        fulfilDate: targetDate,
        slotId: config.slots[0].id,
        lines: [{ type: 'simple', productId: simpleProduct.id, qty: 1, pricePaise: simpleProduct.pricePaise }],
      });
    }

    // Customers can't read orders in live mode: checkout asks for counts only.
    const listOrders = vi.spyOn(repo, 'listOrders');
    const getAvailability = vi.spyOn(repo, 'getAvailability');
    render(<MenuClient shop={config} products={products.filter((p) => p.active)} />);
    const trayPanel = screen.getByTestId('tray-panel');
    await waitFor(() => {
      expect((within(trayPanel).getByRole('button', { name: 'Check out' }) as HTMLButtonElement).disabled).toBe(false);
    });
    fireEvent.click(within(trayPanel).getByRole('button', { name: 'Check out' }));

    const dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(dialog.textContent).toContain('Full');
    });
    expect(listOrders).not.toHaveBeenCalled();
    expect(getAvailability).toHaveBeenCalledWith('eroor-demo', targetDate);
    listOrders.mockRestore();
    getAvailability.mockRestore();
    expect(dialog.textContent).toMatch(/Needs 24h notice|Closed/);
    const fullSlotBtn = within(dialog).getByRole('button', { name: /Full/i }) as HTMLButtonElement;
    expect(fullSlotBtn.disabled).toBe(true);
  });

  it('keeps SuccessView mounted after onClearTray changes leadTime.earliestDate for 24h lead-time items', async () => {
    // 10:00 IST on Friday Dec 4 (before 11:00 cutoff): empty tray allows same-day Dec 4, 24h cake pushes earliestDate to Dec 5
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-04T04:30:00Z'));

    try {
      const cakeProduct = products.find((p) => p.id === 'signature-celebration-cake')!;
      getTrayApi('eroor-demo').addOptionsLine(
        cakeProduct,
        { weight: '0.5', flavour: 'truffle', eggless: false },
        1,
      );

      render(<MenuClient shop={config} products={products.filter((p) => p.active)} />);

      const trayPanel = screen.getByTestId('tray-panel');
      await waitFor(() => {
        expect((within(trayPanel).getByRole('button', { name: 'Check out' }) as HTMLButtonElement).disabled).toBe(false);
      });

      fireEvent.click(within(trayPanel).getByRole('button', { name: 'Check out' }));
      const dialog = await screen.findByRole('dialog');

      fireEvent.click(within(dialog).getByRole('button', { name: /Continue/i }));
      await waitFor(() => expect(dialog.textContent).toContain('Step 2 of 3'));

      fireEvent.change(within(dialog).getByLabelText(/Your name/i), { target: { value: 'Kavya Das' } });
      fireEvent.change(within(dialog).getByLabelText(/WhatsApp number/i), { target: { value: '9847012345' } });
      fireEvent.click(within(dialog).getByRole('button', { name: /Review order/i }));
      await waitFor(() => expect(dialog.textContent).toContain('Step 3 of 3'));

      fireEvent.click(within(dialog).getByRole('button', { name: /Place order/i }));

      await waitFor(() => {
        expect(getTrayApi('eroor-demo').lines).toHaveLength(0);
        expect(dialog.textContent).toMatch(/ED-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}/);
      });
      expect(within(dialog).getByRole('link', { name: /Confirm on WhatsApp/i })).toBeTruthy();
      expect(dialog.textContent).not.toContain('Step 1 of 3');
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows Pickup only and disables Delivery cleanly when the shop has no delivery', async () => {
    const pickupOnlyShop = { ...config, deliveryZones: [], deliveryBands: [] };
    getTrayApi('eroor-demo').setSimpleQty(simpleProduct.id, 2, simpleProduct.pricePaise);

    render(<MenuClient shop={pickupOnlyShop} products={products.filter((p) => p.active)} />);
    const trayPanel = screen.getByTestId('tray-panel');
    await waitFor(() => {
      expect((within(trayPanel).getByRole('button', { name: 'Check out' }) as HTMLButtonElement).disabled).toBe(false);
    });

    fireEvent.click(within(trayPanel).getByRole('button', { name: 'Check out' }));
    const dialog = await screen.findByRole('dialog');

    const deliveryBtn = within(dialog).getByRole('button', { name: /Delivery/i }) as HTMLButtonElement;
    expect(deliveryBtn.disabled).toBe(true);
    expect(dialog.textContent).toContain('Pickup only');
    expect(dialog.textContent).not.toContain('∞');
    expect(dialog.textContent).not.toContain('Infinity');
  });
});

describe('/s/[slug]/order/[code] UPI & live status page', () => {
  const simpleProduct = products.find((p) => p.id === 'wheat-cinnamon-rolls-4')!;

  beforeEach(() => {
    window.localStorage.clear();
    mockNotFound.mockClear();
    vi.mocked(QRCode.toDataURL).mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('calls notFound for unknown shop slug', async () => {
    await expect(
      OrderStatusPage({ params: Promise.resolve({ slug: 'missing-shop', code: 'ED-2345' }), searchParams: Promise.resolve({}) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('shows not-found state when the order link has no or a wrong token', async () => {
    const repo = getOrderRepository();
    const order = await repo.createOrder('eroor-demo', {
      customerName: 'Meera Pillai',
      whatsapp: '9847012345',
      method: 'pickup',
      fulfilDate: '2026-12-06',
      slotId: 'morning',
      lines: [{ type: 'simple', productId: simpleProduct.id, qty: 1, pricePaise: simpleProduct.pricePaise }],
    });
    for (const searchParams of [{}, { k: 'wrong' }]) {
      const tree = await OrderStatusPage({
        params: Promise.resolve({ slug: 'eroor-demo', code: order.code }),
        searchParams: Promise.resolve(searchParams),
      });
      const { unmount } = render(tree);
      await waitFor(() => expect(screen.getByText(`Order ${order.code} not found`)).toBeTruthy());
      unmount();
    }
  });

  it('shows WhatsApp link while status is new, then switches live to UPI deposit-first link and QR when confirmed', async () => {
    const repo = getOrderRepository();
    const order = await repo.createOrder('eroor-demo', {
      customerName: 'Meera Pillai',
      whatsapp: '9847012345',
      method: 'pickup',
      fulfilDate: '2026-12-06',
      slotId: 'morning',
      lines: [{ type: 'simple', productId: simpleProduct.id, qty: 2, pricePaise: simpleProduct.pricePaise * 2 }],
    });

    const tree = await OrderStatusPage({
      params: Promise.resolve({ slug: 'eroor-demo', code: order.code }),
      searchParams: Promise.resolve({ k: order.accessToken }),
    });
    render(tree);

    await waitFor(() => {
      expect(screen.getByText(order.code)).toBeTruthy();
      expect(screen.getByRole('link', { name: /Confirm on WhatsApp/i })).toBeTruthy();
    });
    expect(screen.queryByRole('link', { name: /Pay.*UPI/i })).toBeNull();

    // Kitchen confirms order with a depositPaise > 0 (simulate deposit-first rule)
    const stored = JSON.parse(window.localStorage.getItem('orders:eroor-demo')!);
    stored[0].depositPaise = 30000; // ₹300 deposit out of ₹760 total
    window.localStorage.setItem('orders:eroor-demo', JSON.stringify(stored));
    await repo.updateOrderStatus('eroor-demo', order.id, 'confirmed');

    await waitFor(() => {
      const upiLink = screen.getByRole('link', { name: /Pay deposit via UPI/i });
      const href = upiLink.getAttribute('href')!;
      expect(href).toContain('upi://pay?');
      expect(href).toContain('am=300');
      expect(href).toContain(`tn=${encodeURIComponent(order.code)}`);
    });

    await waitFor(() => {
      expect(QRCode.toDataURL).toHaveBeenCalled();
      const qrImg = screen.getByAltText(`UPI QR code for ${order.code}`);
      expect(qrImg.getAttribute('src')).toBe('data:image/png;base64,MOCK_QR_DATA');
    });

    // After deposit is recorded, UPI link switches to remaining balance (760 - 300 = 460)
    await repo.updateOrderPayment('eroor-demo', order.id, 'deposit_paid', 30000);
    await waitFor(() => {
      const balanceLink = screen.getByRole('link', { name: /Pay remaining balance/i });
      expect(balanceLink.getAttribute('href')).toContain('am=460');
    });
  });
});
