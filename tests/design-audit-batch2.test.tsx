// @vitest-environment jsdom
// Design audit Batch 2 (F6, F9–F15).
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup } from '@testing-library/react';
import { formatDayDate } from '@/lib/format';

afterEach(cleanup);

describe('F6 friendly dates', () => {
  it('shows an ISO day as "Fri 11 Dec"', () => {
    expect(formatDayDate('2026-12-11')).toBe('Fri 11 Dec');
    expect(formatDayDate('2026-12-14')).toBe('Mon 14 Dec');
  });

  it('keeps the same calendar day whatever the time of day in India', () => {
    // A date string has no time: it must not slip a day either side of IST midnight.
    expect(formatDayDate('2027-01-01')).toBe('Fri 1 Jan');
    expect(formatDayDate('2026-02-28')).toBe('Sat 28 Feb');
  });

  it('leaves anything that is not a date alone', () => {
    expect(formatDayDate('')).toBe('');
    expect(formatDayDate('soon')).toBe('soon');
  });

  it('is used on the kitchen order card and the custom cake form', () => {
    expect(readFileSync('components/kitchen/OrderCard.tsx', 'utf8')).toContain('formatDayDate(order.fulfilDate)');
    expect(readFileSync('components/custom/EnquiryForm.tsx', 'utf8')).toContain('formatDayDate(minDate)');
  });
});

describe('F7 one main and one quiet button on the landing page', () => {
  it('uses only btn-main and btn-quiet for the calls to action', () => {
    for (const file of ['Hero', 'FinalCta', 'Pricing', 'DesignShelf', 'LandingNav']) {
      const src = readFileSync(`components/landing/${file}.tsx`, 'utf8');
      expect(src, file).not.toContain('btn-sticker');
      expect(src, file).toMatch(/btn-(main|quiet)/);
    }
    const pricing = readFileSync('components/landing/Pricing.tsx', 'utf8');
    expect(pricing).toContain("plan.highlight ? 'btn-main' : 'btn-quiet'");
  });
});
