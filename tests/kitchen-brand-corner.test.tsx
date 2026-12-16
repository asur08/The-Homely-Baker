// @vitest-environment jsdom
// The desktop kitchen had an empty top-left corner: the welcome banner sat above the whole page,
// so the dark sidebar started below it. Now the sidebar starts at the top with the brand mark,
// and the banner sits in the main column.
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { WelcomeBanner } from '@/components/kitchen/WelcomeBanner';
import { BRAND_NAME } from '@/lib/brand';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

afterEach(cleanup);

describe('kitchen top-left corner', () => {
  it('puts the brand mark at the top of the sidebar, linking home, above the shop name', () => {
    const { container } = render(<KitchenShell shop={config} products={products} />);
    const aside = container.querySelector('aside');
    expect(aside).not.toBeNull();
    const brand = within(aside as HTMLElement).getByRole('link', { name: BRAND_NAME });
    expect(brand.getAttribute('href')).toBe('/');
    const shopHeading = within(aside as HTMLElement).getByRole('heading', { level: 1, name: config.name });
    // The brand link comes before the shop name in the sidebar.
    expect(brand.compareDocumentPosition(shopHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the welcome banner inside the main column, not above the sidebar', () => {
    const { container } = render(
      <KitchenShell shop={config} products={products} banner={<WelcomeBanner slug={config.slug} />} />,
    );
    const text = screen.getByText(/Your bakery is live/);
    expect(text.closest('main')).not.toBeNull();
    // The shell's outer box is the first thing on the page: nothing sits above the sidebar.
    expect(container.firstElementChild?.querySelector('aside')).not.toBeNull();
  });
});
