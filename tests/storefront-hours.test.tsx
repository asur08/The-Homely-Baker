// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { calculateEarliestDates } from '@/lib/lead-time';
import { getSlotAvailability } from '@/lib/slots';
import type { ShopConfig } from '@/lib/types';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { copy as eroorCopy } from '@/tenants/eroor-demo/copy';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';
import { LeadTimeNote } from '@/components/menu/LeadTimeNote';
import { StepHow, type StepHowValues } from '@/components/checkout/StepHow';
import { Footer } from '@/components/site/Footer';
import { Hero } from '@/components/site/Hero';
import { BoxSizes } from '@/components/site/BoxSizes';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/s/eroor-demo',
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

afterEach(() => {
  cleanup();
});

const eveningShop: ShopConfig = {
  ...eroorConfig,
  openTime: '10:00',
  closeTime: '21:00',
  sameDayCutoff: '18:00',
  closedDays: [],
  hours: 'Every day, 10:00 AM – 9:00 PM',
};

describe('Storefront operating hours & cut-off display', () => {
  it('LeadTimeNote displays operating hours and 12h same-day cut-off even with empty tray or lead-time item', () => {
    render(<LeadTimeNote shop={eveningShop} products={eroorProducts} lines={[]} />);
    expect(screen.getByText(/Every day, 10:00 AM – 9:00 PM/)).toBeTruthy();
    expect(screen.getByText(/6:00 PM IST/)).toBeTruthy();

    cleanup();
    const cake = eroorProducts.find((p) => p.leadHours > 0)!;
    render(
      <LeadTimeNote
        shop={eveningShop}
        products={eroorProducts}
        lines={[{ type: 'simple', productId: cake.id, qty: 1, pricePaise: cake.pricePaise }]}
      />,
    );
    expect(screen.getByText(new RegExp(`${cake.name} needs ${cake.leadHours}h notice`))).toBeTruthy();
    expect(screen.getByText(/10:00 AM – 9:00 PM/)).toBeTruthy();
    expect(screen.getByText(/6:00 PM IST/)).toBeTruthy();
  });

  it('StepHow displays operating hours and formatted 12h same-day cut-off', () => {
    const leadTime = calculateEarliestDates({
      config: eveningShop,
      products: eroorProducts,
      lines: [],
      now: new Date('2026-12-04T05:00:00Z'),
    });
    const slots = getSlotAvailability(eveningShop, [], leadTime.earliestDate ?? '2026-12-04');
    const values: StepHowValues = {
      method: 'pickup',
      pincode: '',
      address: '',
      landmark: '',
      fulfilDate: leadTime.earliestDate ?? '',
      slotId: slots[0]?.id ?? '',
    };

    render(
      <StepHow
        shop={eveningShop}
        subtotalPaise={60000}
        leadTime={leadTime}
        slots={slots}
        values={values}
        onChange={vi.fn()}
        onNext={vi.fn()}
      />,
    );

    expect(screen.getByText(/Every day, 10:00 AM – 9:00 PM/)).toBeTruthy();
    expect(screen.getByText(/6:00 PM IST/)).toBeTruthy();
  });

  it('Footer and Hero display operating hours and formatted 12h same-day cut-off', () => {
    render(<Footer shop={eveningShop} copy={eroorCopy} />);
    expect(screen.getByText(/Every day, 10:00 AM – 9:00 PM/)).toBeTruthy();
    expect(screen.getByText(/Same-day orders close at 6:00 PM IST/)).toBeTruthy();

    cleanup();
    render(
      <Hero
        shop={eveningShop}
        copy={eroorCopy}
        featuredProducts={eroorProducts.filter((p) => p.active && p.featured)}
      />,
    );
    expect(screen.getByText(/Every day, 10:00 AM – 9:00 PM/)).toBeTruthy();
    expect(screen.getByText(/Same-day cutoff: 6:00 PM IST/)).toBeTruthy();
    expect(screen.queryByText(/18:00 IST/)).toBeNull();
  });

  it('BoxSizes shows sum-of-items starting prices for DEFAULT_CUSTOM_BOX + allowInBox items and hides when empty', () => {
    const customBoxShop: ShopConfig = {
      ...eveningShop,
      boxes: [
        {
          id: 'custom-box',
          name: 'Build-Your-Own Box',
          group: 'custom-box',
          slotShape: 'square',
          sizes: [4, 6, 12].map((size) => ({
            size,
            label: `Box of ${size}`,
            pricePaise: 0,
          })),
        },
      ],
    };

    const singleEligible = eroorProducts
      .filter((p) => p.active && p.orderStyle === 'simple')
      .slice(0, 1)
      .map((p) => ({ ...p, pricePaise: 12000, allowInBox: true }));

    // Equal min & max price -> "for ₹480", "for ₹720", "for ₹1,440" (never ₹0)
    render(<BoxSizes shop={customBoxShop} products={singleEligible} />);
    expect(screen.getByText(/4 treats for ₹480/)).toBeTruthy();
    expect(screen.getByText(/6 treats for ₹720/)).toBeTruthy();
    expect(screen.getByText(/12 treats for ₹1,440/)).toBeTruthy();
    expect(screen.queryByText(/₹0/)).toBeNull();

    // Mixed prices -> "from ₹480" etc.
    cleanup();
    const mixedEligible = [
      ...singleEligible,
      { ...singleEligible[0], id: 'extra-treat', name: 'Extra Treat', pricePaise: 18000, allowInBox: true },
    ];
    render(<BoxSizes shop={customBoxShop} products={mixedEligible} />);
    expect(screen.getByText(/4 treats from ₹480/)).toBeTruthy();
    expect(screen.getByText(/6 treats from ₹720/)).toBeTruthy();
    expect(screen.getByText(/12 treats from ₹1,440/)).toBeTruthy();

    // No eligible box products -> renders null (never falls back to cake)
    cleanup();
    const cakeOnly = eroorProducts.filter((p) => p.orderStyle === 'options');
    const { container } = render(<BoxSizes shop={customBoxShop} products={cakeOnly} />);
    expect(container.innerHTML).toBe('');
  });
});
