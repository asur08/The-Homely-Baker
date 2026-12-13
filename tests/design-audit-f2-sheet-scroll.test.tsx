// @vitest-environment jsdom
// Design audit F2: with a sheet open, the mouse wheel moved the page behind it (Lenis), not the sheet.
import React, { useState } from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import type Lenis from 'lenis';
import { LenisContext } from '@/components/site/SmoothScrollProvider';
import { BoxBuilderModal } from '@/components/menu/BoxBuilderModal';
import { ProductSheet } from '@/components/menu/ProductSheet';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

function fakeLenis() {
  return { stop: vi.fn(), start: vi.fn() } as unknown as Lenis & {
    stop: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
  };
}

const cake = products.find((p) => p.id === 'signature-celebration-cake')!;

function Harness({ lenis }: { lenis: Lenis }) {
  const [open, setOpen] = useState(true);
  return (
    <LenisContext.Provider value={lenis}>
      <ProductSheet shopSlug="eroor-demo" product={open ? cake : null} onClose={() => setOpen(false)} onConfirm={() => {}} />
    </LenisContext.Provider>
  );
}

describe('F2 sheets scroll on their own', () => {
  afterEach(() => {
    cleanup();
    document.body.style.overflow = '';
  });

  it('loads the Lenis stylesheet once, in the provider', () => {
    const src = readFileSync('components/site/SmoothScrollProvider.tsx', 'utf8');
    expect(src).toContain("import 'lenis/dist/lenis.css'");
  });

  it('marks the scrolling part of every sheet so Lenis leaves it alone', () => {
    for (const file of [
      'components/menu/ProductSheet.tsx',
      'components/menu/MobileTrayBar.tsx',
      'components/checkout/CheckoutModal.tsx',
      'components/menu/BoxBuilderModal.tsx',
    ]) {
      expect(readFileSync(file, 'utf8'), file).toContain('data-lenis-prevent');
    }
  });

  it('stops page smooth-scroll while the cake sheet is open and restarts it on close', () => {
    const lenis = fakeLenis();
    const { getByRole, getByLabelText } = render(<Harness lenis={lenis} />);
    expect(getByRole('dialog').hasAttribute('data-lenis-prevent')).toBe(true);
    expect(lenis.stop).toHaveBeenCalled();
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(getByLabelText('Close options'));
    expect(lenis.start).toHaveBeenCalled();
    expect(document.body.style.overflow).toBe('');
  });

  it('restarts page scroll if the sheet is removed while open', () => {
    const lenis = fakeLenis();
    const { unmount } = render(<Harness lenis={lenis} />);
    unmount();
    expect(lenis.start).toHaveBeenCalled();
  });

  it('stops page smooth-scroll while BoxBuilderModal is open and restarts it on close', () => {
    const lenis = fakeLenis();
    function BoxHarness() {
      const [open, setOpen] = useState(true);
      return (
        <LenisContext.Provider value={lenis}>
          <BoxBuilderModal
            open={open}
            onClose={() => setOpen(false)}
            boxes={config.boxes}
            products={products}
            openBox={null}
            selectedBoxId={config.boxes[0].id}
            selectedSize={4}
            onSelectBoxSize={() => {}}
            onAddToBox={() => {}}
            onRemoveSlot={() => {}}
            onFillBoxWith={() => {}}
            onCommitBox={() => {}}
            onDiscardBox={() => {}}
          />
        </LenisContext.Provider>
      );
    }
    const { getByRole, getByLabelText } = render(<BoxHarness />);
    expect(getByRole('dialog').hasAttribute('data-lenis-prevent')).toBe(true);
    expect(lenis.stop).toHaveBeenCalled();
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(getByLabelText('Close box builder'));
    expect(lenis.start).toHaveBeenCalled();
    expect(document.body.style.overflow).toBe('');
  });
});
