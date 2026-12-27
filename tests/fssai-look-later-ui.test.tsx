// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

import { FssaiAdminView } from '@/components/admin/FssaiAdminView';
import type { FssaiAdminRow } from '@/lib/fssai';

afterEach(cleanup);

const row = (over: Partial<FssaiAdminRow>): FssaiAdminRow => ({
  shopId: '7e57ab1e-0000-4000-8000-000000000001',
  shopSlug: 'asha-bakes',
  shopName: 'Asha Bakes',
  fssaiNumber: '21326000001234',
  status: 'approved',
  source: 'auto',
  nameOnRecord: 'Asha Bakes',
  hasCertificate: false,
  submittedAt: '2026-12-27T06:30:00.000Z',
  ...over,
});

describe('FSSAI admin: look-later list (5, 15)', () => {
  it('shows a shop-name-only approval under "Look when you have time", others under "Checked"', () => {
    render(
      <FssaiAdminView
        initialRows={[
          row({ reviewReason: 'Approved automatically on the shop name only.' }),
          row({ shopId: '7e57ab1e-0000-4000-8000-000000000002', shopName: 'Banana Bakes', shopSlug: 'banana' }),
        ]}
      />,
    );
    const lookLater = screen.getByRole('heading', { name: /Look when you have time \(1\)/ }).closest('section')!;
    expect(within(lookLater).getByText('Asha Bakes')).toBeTruthy();
    expect(within(lookLater).getByText(/The shop is live/)).toBeTruthy();
    const checked = screen.getByRole('heading', { name: /^Checked \(1\)/ }).closest('section')!;
    expect(within(checked).getByText('Banana Bakes')).toBeTruthy();
  });
});
