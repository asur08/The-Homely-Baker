// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { calculateEarliestDates } from '@/lib/lead-time';
import { getSlotAvailability } from '@/lib/slots';
import type { ShopConfig } from '@/lib/types';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';
import { LeadTimeNote } from '@/components/menu/LeadTimeNote';
import { StepHow, type StepHowValues } from '@/components/checkout/StepHow';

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
      zone: '',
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
});
