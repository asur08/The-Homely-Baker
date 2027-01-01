// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { formatInr } from '@/lib/format';
import { resizeImageToDataUrl } from '@/lib/image-resize';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { getOrderRepository } from '@/lib/repo';
import { EnquiryInputSchema } from '@/lib/schemas';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import CustomCakePage from '@/app/s/[slug]/(site)/custom/page';
import KitchenPage from '@/app/s/[slug]/kitchen/page';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { ToastStack, useToastStore } from '@/components/ui/ToastStack';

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
  usePathname: () => '/s/eroor-demo/custom',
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

describe('EnquiryInputSchema and resizeImageToDataUrl', () => {
  it('requires a pincode when method is delivery while keeping address optional', () => {
    const base = {
      occasion: 'Birthday',
      neededDate: '2026-12-10',
      weightKg: 1.5,
      flavour: 'Belgian Dark Chocolate',
      eggless: true,
      notes: 'Pastel floral theme',
      photoUrls: [],
      customerName: 'Divya Menon',
      whatsapp: '9847012345',
    };

    const missingPincode = EnquiryInputSchema.safeParse({ ...base, method: 'delivery' });
    expect(missingPincode.success).toBe(false);

    const withPincodeNoAddress = EnquiryInputSchema.safeParse({
      ...base,
      method: 'delivery',
      pincode: '682306',
      pin: { lat: 9.965, lng: 76.3305 },
    });
    expect(withPincodeNoAddress.success).toBe(true);
  });

  it('validates image MIME and 15MB limit and falls back cleanly in jsdom', async () => {
    const textFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    await expect(resizeImageToDataUrl(textFile)).rejects.toThrow(/image/i);

    const oversized = new File([new Uint8Array(15 * 1024 * 1024 + 1)], 'huge.jpg', {
      type: 'image/jpeg',
    });
    await expect(resizeImageToDataUrl(oversized)).rejects.toThrow(/15 MB/i);

    const smallPng = new File(['pngbytes'], 'cake.png', { type: 'image/png' });
    const dataUrl = await resizeImageToDataUrl(smallPng);
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });
});

describe('/s/[slug]/custom cake enquiry page', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockNotFound.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('calls notFound for unknown shop slug', async () => {
    await expect(
      CustomCakePage({
        params: Promise.resolve({ slug: 'unknown-shop' }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('pre-fills from ?product=, enforces customLeadDays, supports Corporate fields, and saves enquiry', async () => {
    const tree = await CustomCakePage({
      params: Promise.resolve({ slug: 'eroor-demo' }),
      searchParams: Promise.resolve({ product: 'signature-celebration-cake' }),
    });
    render(tree);

    const flavourInput = screen.getByLabelText(/Flavour/i) as HTMLInputElement;
    expect(flavourInput.value).toContain('Signature Celebration Cake');

    // Switch occasion to Corporate -> reveals optional company and quantity inputs
    fireEvent.change(screen.getByLabelText(/Occasion/i), { target: { value: 'Corporate' } });
    const companyInput = screen.getByLabelText(/Company/i);
    const quantityInput = screen.getByLabelText(/Quantity/i);
    fireEvent.change(companyInput, { target: { value: 'Kochi Design Studio' } });
    fireEvent.change(quantityInput, { target: { value: '25' } });

    const todayIst = toIstDateString(new Date());
    const tooEarlyDate = addDaysToDateString(todayIst, config.customLeadDays - 1);
    const validDate = addDaysToDateString(todayIst, config.customLeadDays);

    fireEvent.change(screen.getByLabelText(/Needed date/i), { target: { value: tooEarlyDate } });
    fireEvent.change(screen.getByLabelText(/Your name/i), { target: { value: 'Arjun Varma' } });
    fireEvent.change(screen.getByLabelText(/WhatsApp number/i), {
      target: { value: '+91 9847012345' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Send custom cake enquiry/i }));

    await waitFor(() => {
      expect(
        screen.getByText(new RegExp(`require at least ${config.customLeadDays} days notice`, 'i')),
      ).toBeTruthy();
    });
    expect(await getOrderRepository().listEnquiries('eroor-demo')).toHaveLength(0);

    // Fix date to valid lead date and select Delivery (needs a map pin and pincode, address optional)
    fireEvent.change(screen.getByLabelText(/Needed date/i), { target: { value: validDate } });
    fireEvent.click(screen.getByRole('button', { name: /Delivery/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Drop test pin' }));
    fireEvent.change(screen.getByLabelText(/Pincode/i), { target: { value: '682306' } });

    fireEvent.click(screen.getByRole('button', { name: /Send custom cake enquiry/i }));

    await waitFor(async () => {
      const enquiries = await getOrderRepository().listEnquiries('eroor-demo');
      expect(enquiries).toHaveLength(1);
    });

    const [saved] = await getOrderRepository().listEnquiries('eroor-demo');
    expect(saved.occasion).toBe('Corporate');
    expect(saved.company).toBe('Kochi Design Studio');
    expect(saved.quantity).toBe(25);
    expect(saved.neededDate).toBe(validDate);
    expect(saved.whatsapp).toBe('9847012345');

    const waLink = screen.getByRole('link', { name: /Send on WhatsApp/i });
    expect(waLink.getAttribute('href')).toContain('https://wa.me/919000000001?text=');
    expect(decodeURIComponent(waLink.getAttribute('href')!)).toContain('Kochi Design Studio');
  });
});

describe('/s/[slug]/kitchen KitchenShell & Proof KPIs', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockNotFound.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('calls notFound for unknown shop slug on kitchen page', async () => {
    await expect(
      KitchenPage({ params: Promise.resolve({ slug: 'missing-shop' }) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('tracks Confirmed Orders, Confirmed ₹, Paid ₹, and Enquiry Quote -> Convert to Order -> Paid', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(<KitchenShell shop={config} products={products.filter((p) => p.active)} />);

    await waitFor(() => {
      expect(screen.getAllByText(config.name).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByRole('link', { name: /Back to site/i }).getAttribute('href')).toBe(
      '/s/eroor-demo',
    );

    const kpiStrip = screen.getByTestId('proof-kpi-strip');
    expect(within(kpiStrip).getByText('Confirmed Orders')).toBeTruthy();
    expect(within(kpiStrip).getByText('Confirmed ₹')).toBeTruthy();
    expect(within(kpiStrip).getByText('Paid ₹')).toBeTruthy();
    expect(within(kpiStrip).getByText('Enquiry Conv.')).toBeTruthy();

    // Simulate an order -> status is 'new', so Confirmed ₹ must remain ₹0
    fireEvent.click(screen.getByRole('button', { name: /Simulate order/i }));

    await waitFor(() => {
      expect(screen.getByText(/1 awaiting WhatsApp/i)).toBeTruthy();
    });
    expect(within(kpiStrip).getByTestId('kpi-confirmed-count').textContent).toBe('0');
    expect(within(kpiStrip).getByTestId('kpi-confirmed-paise').textContent).toBe(formatInr(0));
    expect(within(kpiStrip).getByTestId('kpi-paid-paise').textContent).toBe(formatInr(0));

    // Confirm simulated order -> Confirmed Orders = 1, Confirmed ₹ = order total, Paid ₹ = ₹0
    fireEvent.click(screen.getByRole('button', { name: /Confirm order/i }));
    const [simOrder] = await getOrderRepository().listOrders('eroor-demo');

    await waitFor(() => {
      expect(within(kpiStrip).getByTestId('kpi-confirmed-count').textContent).toBe('1');
      expect(within(kpiStrip).getByTestId('kpi-confirmed-paise').textContent).toBe(
        formatInr(simOrder.totalPaise),
      );
    });
    expect(within(kpiStrip).getByTestId('kpi-paid-paise').textContent).toBe(formatInr(0));

    // Mark Paid on simulated order -> Paid ₹ updates
    fireEvent.click(screen.getByRole('button', { name: 'Mark Paid' }));
    await waitFor(() => {
      expect(within(kpiStrip).getByTestId('kpi-paid-paise').textContent).toBe(
        formatInr(simOrder.totalPaise),
      );
    });

    // Switch to Enquiries tab, simulate an enquiry, quote ₹2,400 with ₹800 deposit, and 1-tap Convert to Order
    fireEvent.click(screen.getByRole('button', { name: /Enquiries/i }));
    fireEvent.click(screen.getByRole('button', { name: /Simulate enquiry/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Quote amount/i)).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText(/Quote amount/i), { target: { value: '2400' } });
    fireEvent.change(screen.getByLabelText(/Deposit/i), { target: { value: '800' } });
    fireEvent.change(screen.getByLabelText(/Quote note/i), {
      target: { value: 'Includes sugar topper' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send quote/i }));

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalled();
      expect(screen.getByRole('button', { name: /Convert to Order/i })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Convert to Order/i }));

    // 1-tap Convert creates confirmed order (₹2,400) -> Confirmed Orders = 2, Confirmed ₹ increases, Conversion = 100%
    const expectedBooked = simOrder.totalPaise + 240000;
    await waitFor(() => {
      expect(within(kpiStrip).getByTestId('kpi-confirmed-count').textContent).toBe('2');
      expect(within(kpiStrip).getByTestId('kpi-confirmed-paise').textContent).toBe(
        formatInr(expectedBooked),
      );
      expect(within(kpiStrip).getByTestId('kpi-conversion-pct').textContent).toBe('100%');
    });

    // Switch back to Board -> converted order shows "Slot TBD" and "Mark Deposit Paid" updates Paid ₹
    fireEvent.click(screen.getByRole('button', { name: /Board/i }));
    await waitFor(() => {
      expect(screen.getByText(/Slot TBD/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Mark Deposit Paid/i }));
    await waitFor(() => {
      expect(within(kpiStrip).getByTestId('kpi-paid-paise').textContent).toBe(
        formatInr(simOrder.totalPaise + 80000),
      );
    });

    // Toggle Taking orders switch updates repository settings and keeps stable accessible name
    const toggleBtn = screen.getByRole('switch', { name: 'Taking orders' });
    fireEvent.click(toggleBtn);
    await waitFor(async () => {
      const settings = await getOrderRepository().getSettings('eroor-demo');
      expect(settings.takingOrders).toBe(false);
    });
    const pausedSwitch = screen.getByRole('switch', { name: 'Taking orders' });
    expect(pausedSwitch.getAttribute('aria-checked')).toBe('false');
    expect(pausedSwitch.textContent).toContain('Paused');

    // Inline cancel confirmation on OrderCard cancels order and subtracts it from Confirmed Orders / Confirmed ₹
    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: /Yes, cancel/i }));
    await waitFor(() => {
      expect(within(kpiStrip).getByTestId('kpi-confirmed-count').textContent).toBe('1');
    });

    // Day filter Today / Tomorrow pills filter orders
    fireEvent.click(screen.getByRole('button', { name: 'Tomorrow' }));
    await waitFor(() => {
      expect(screen.getByText(/No orders for this view yet/i)).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /Order page/i }).length).toBeGreaterThanOrEqual(2);
    });
  });

  it('shows delivery zone/servings/budget on EnquiryCard, hides Override address for pickup, and toasts mutation errors', async () => {
    const repo = getOrderRepository();
    const pickupEnq = await repo.createEnquiry('eroor-demo', {
      occasion: 'Birthday',
      neededDate: '2026-12-10',
      weightKg: 1,
      flavour: 'Vanilla Bean',
      eggless: true,
      notes: 'Minimalist white',
      photoUrls: [],
      method: 'pickup',
      customerName: 'Neha Jose',
      whatsapp: '9847000011',
    });
    await repo.saveQuote('eroor-demo', pickupEnq.id, { quotePaise: 150000 });

    const deliveryEnq = await repo.createEnquiry('eroor-demo', {
      occasion: 'Wedding',
      neededDate: '2026-12-12',
      servings: 45,
      weightKg: 3,
      budget: '₹5,000',
      flavour: 'Pistachio Rose',
      eggless: false,
      notes: 'Two-tier floral',
      photoUrls: [],
      method: 'delivery',
      pin: { lat: 9.9905, lng: 76.3305 },
      pincode: '682306',
      customerName: 'Kiran Thomas',
      whatsapp: '9847000022',
    });
    await repo.saveQuote('eroor-demo', deliveryEnq.id, { quotePaise: 480000 });

    const order = await repo.createOrder('eroor-demo', {
      customerName: 'Test Guest',
      whatsapp: '9847000033',
      method: 'pickup',
      fulfilDate: '2026-12-06',
      slotId: config.slots[0].id,
      lines: [
        {
          type: 'simple',
          productId: products.find((p) => p.orderStyle === 'simple')!.id,
          qty: 1,
          pricePaise: 38000,
        },
      ],
    });
    const statusSpy = vi
      .spyOn(repo, 'updateOrderStatus')
      .mockRejectedValueOnce(new Error('Kitchen sync failed'));

    useToastStore.setState({ toasts: [] });
    render(
      <>
        <KitchenShell shop={config} products={products.filter((p) => p.active)} />
        <ToastStack />
      </>,
    );

    await waitFor(() => {
      expect(screen.getByText(order.code)).toBeTruthy();
    });

    // Rejected mutation surfaces error toast cleanly without unhandled rejection
    fireEvent.click(screen.getByRole('button', { name: /Confirm order/i }));
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('Kitchen sync failed');
    });

    // Failed cancel keeps inline cancel confirmation open instead of dismissing it
    statusSpy.mockRejectedValueOnce(new Error('Cancel sync failed'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: /Yes, cancel/i }));
    await waitFor(() => {
      expect(screen.getByText('Cancel sync failed')).toBeTruthy();
    });
    expect(screen.getByText(`Cancel order ${order.code}?`)).toBeTruthy();
    statusSpy.mockRestore();

    // Switch to Enquiries and verify method/zone, servings, budget, and delivery-only Override address
    fireEvent.click(screen.getByRole('button', { name: /Enquiries/i }));
    await waitFor(() => {
      expect(screen.getByText('Delivery · 4.7 km, 682306')).toBeTruthy();
      expect(screen.getByText('Delivery fee ₹70 is added to your quote.')).toBeTruthy();
      expect(screen.getByText(`Pickup · ${config.area}`)).toBeTruthy();
      expect(screen.getByText(/~45 servings/)).toBeTruthy();
      expect(screen.getByText('₹5,000')).toBeTruthy();
    });

    const overrideToggles = screen.getAllByRole('button', { name: /Optional slot/i });
    for (const toggle of overrideToggles) {
      fireEvent.click(toggle);
    }
    // Only the delivery enquiry renders "Override address"
    expect(screen.getAllByLabelText('Override address')).toHaveLength(1);
    expect(screen.getAllByLabelText('Override slot')).toHaveLength(2);
  });

  it('attaches and removes reference photos in /custom PhotoUpload', async () => {
    const tree = await CustomCakePage({
      params: Promise.resolve({ slug: 'eroor-demo' }),
      searchParams: Promise.resolve({}),
    });
    render(tree);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    const imgFile = new File(['imgbytes'], 'ref.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [imgFile] } });

    await waitFor(() => {
      expect(screen.getByText('1/3 attached')).toBeTruthy();
      expect(screen.getByAltText('Reference inspiration 1')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 1' }));
    await waitFor(() => {
      expect(screen.getByText('0/3 attached')).toBeTruthy();
    });
  });
});
