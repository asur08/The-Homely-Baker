import { describe, expect, it } from 'vitest';
import { normalizeIndianPhone, toWhatsAppNumber } from '@/lib/phone';

describe('phone', () => {
  it('normalizes common Indian formats', () => {
    for (const raw of ['9847012345', '+91 98470-12345', '098470 12345', '919847012345', ' 98470 12345 ']) {
      expect(normalizeIndianPhone(raw)).toBe('9847012345');
    }
    expect(normalizeIndianPhone('12345')).toBe('12345');
    expect(toWhatsAppNumber('098470 12345')).toBe('919847012345');
    expect(toWhatsAppNumber('919000000001')).toBe('919000000001');
  });
});
