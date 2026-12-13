// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { PrepListView } from '@/components/kitchen/PrepListView';
import { MenuClient } from '@/components/menu/MenuClient';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { config as candyConfig } from '@/tenants/candy-demo/config';
import { products as candyProducts } from '@/tenants/candy-demo/products';
import type { Order } from '@/lib/types';

describe('motion safety, ProductVisual fallback, and PrepListView aggregation', () => {
  it('detects reduced motion safely from matchMedia', () => {
    const orig = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    expect(prefersReducedMotion()).toBe(true);
    window.matchMedia = orig;
  });

  it('renders cut-out image when present and falls back to ShapePlaceholder when omitted', () => {
    const { rerender } = render(
      <ProductVisual
        productId="test-item"
        name="Pistachio Macaron"
        shape="round"
        bg="#DDE6D5"
        image="/tenants/eroor-demo/images/pistachio-macaron.webp"
      />,
    );
    expect(screen.getByAltText('Pistachio Macaron').getAttribute('src')).toContain(
      'pistachio-macaron.webp',
    );

    rerender(
      <ProductVisual productId="test-item" name="Fallback Treat" shape="square" bg="#F2E5D0" />,
    );
    expect(screen.getByTestId('shape-placeholder')).toBeTruthy();
  });

  it('aggregates box inner items and simple items in PrepListView while excluding handed/cancelled', () => {
    const boxProd = products.find((p) => p.orderStyle === 'box')!;
    const simpleProd = products.find((p) => p.orderStyle === 'simple')!;
    const orders: Order[] = [
      {
        id: '1',
        shopSlug: config.slug,
        code: 'ED-1111',
        accessToken: 'tok',
        status: 'preparing',
        paymentStatus: 'unpaid',
        paidPaise: 0,
        depositPaise: 0,
        customerName: 'Asha',
        whatsapp: '9847000001',
        method: 'pickup',
        fulfilDate: '2026-12-10',
        slotId: config.slots[0].id,
        lines: [
          {
            type: 'box',
            boxId: config.boxes[0].id,
            size: 4,
            items: [{ productId: boxProd.id, qty: 4 }],
            pricePaise: 52000,
          },
          { type: 'simple', productId: simpleProd.id, qty: 2, pricePaise: 76000 },
        ],
        subtotalPaise: 128000,
        deliveryPaise: 0,
        totalPaise: 128000,
        source: 'site',
        createdAt: new Date().toISOString(),
        statusChangedAt: new Date().toISOString(),
      },
      {
        id: '2',
        shopSlug: config.slug,
        code: 'ED-2222',
        accessToken: 'tok',
        status: 'handed',
        paymentStatus: 'paid',
        paidPaise: 38000,
        depositPaise: 0,
        customerName: 'Binu',
        whatsapp: '9847000002',
        method: 'pickup',
        fulfilDate: '2026-12-10',
        slotId: config.slots[0].id,
        lines: [{ type: 'simple', productId: simpleProd.id, qty: 5, pricePaise: 190000 }],
        subtotalPaise: 190000,
        deliveryPaise: 0,
        totalPaise: 190000,
        source: 'site',
        createdAt: new Date().toISOString(),
        statusChangedAt: new Date().toISOString(),
      },
    ];

    render(<PrepListView orders={orders} products={products} />);
    const view = screen.getByTestId('prep-list-view');
    expect(view.textContent).toContain(boxProd.name);
    expect(view.textContent).toContain('4');
    expect(view.textContent).toContain(simpleProd.name);
    expect(view.textContent).toContain('2');
    expect(view.textContent).not.toContain('7');
  });

  it('opens BoxBuilderModal with box slots and supports Chef mix assortment fill for candy-demo', () => {
    window.localStorage.clear();
    const { container } = render(
      <MenuClient shop={candyConfig} products={candyProducts.filter((p) => p.active)} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Build a box/i }));
    fireEvent.click(screen.getByRole('button', { name: /Box of 6/i }));
    const slots = container.querySelectorAll('[data-box-slot-index]');
    expect(slots).toHaveLength(6);

    fireEvent.click(screen.getByRole('button', { name: /Chef's mix/i }));
    expect(within(screen.getByTestId('box-builder')).getByText('Box: 6 of 6')).toBeTruthy();
  });
});
