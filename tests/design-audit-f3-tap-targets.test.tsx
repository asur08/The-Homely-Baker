// @vitest-environment jsdom
// Design audit F3: basket and settings controls were 13–16 px, too small for a thumb.
// A control is big enough when it is 44 px itself (h-11/min-h-11) or has the 44 px `hit-area`.
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { TrayContents } from '@/components/menu/TrayPanel';
import { SettingsView } from '@/components/kitchen/SettingsView';
import { createDemoAdminRepository } from '@/lib/repo/demo-admin';
import { config } from '@/tenants/eroor-demo/config';
import { copy } from '@/tenants/eroor-demo/copy';
import { products } from '@/tenants/eroor-demo/products';

afterEach(cleanup);

const TAP = /(^|\s)(hit-area|min-h-11|h-11|h-12)(\s|$)/;
const bigEnough = (el: Element) => TAP.test(el.className) || TAP.test(el.closest('label')?.className ?? '');

describe('F3 tap targets', () => {
  it('every basket control is big enough to tap', () => {
    const simple = products.find((p) => p.orderStyle === 'simple')!;
    render(
      <TrayContents
        shop={config}
        products={products}
        lines={[{ type: 'simple', productId: simple.id, qty: 2, pricePaise: simple.pricePaise * 2 }]}
        openBox={null}
        checkoutState={{ ok: true }}
        takingOrders
        onSetSimpleQty={() => {}}
        onRemoveLine={() => {}}
        onClearTray={() => {}}
        onCheckout={() => {}}
      />,
    );
    for (const name of [/^Decrease/, /^Increase/, /^Remove/, /^Clear$/]) {
      const button = screen.getByRole('button', { name });
      expect(bigEnough(button), String(name)).toBe(true);
    }
  });

  it('settings checkboxes and radios sit in 44 px rows', () => {
    render(<SettingsView shop={config} copy={copy} chime repo={createDemoAdminRepository()} />);
    // Design-picker radios are hidden inside large picture cards, so they are skipped here.
    const toggles = [...screen.getAllByRole('checkbox'), ...screen.getAllByRole('radio')].filter(
      (el) => !el.classList.contains('sr-only'),
    );
    expect(toggles.length).toBeGreaterThan(8);
    for (const el of toggles) expect(bigEnough(el), el.outerHTML.slice(0, 80)).toBe(true);
    for (const name of [/add a time slot/i, /add a delivery area/i]) {
      expect(bigEnough(screen.getByRole('button', { name }))).toBe(true);
    }
  });
});
