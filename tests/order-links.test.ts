import { describe, expect, it } from 'vitest';
import { generateAccessToken } from '@/lib/order-code';
import { orderStatusPath } from '@/lib/order-links';

describe('order links', () => {
  it('generateAccessToken returns 32 url-safe chars and differs each call', () => {
    const a = generateAccessToken();
    const b = generateAccessToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(b).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(a).not.toBe(b);
  });

  it('orderStatusPath includes the token', () => {
    expect(orderStatusPath('eroor-demo', { code: 'ED-4F88', accessToken: 'abc' })).toBe(
      '/s/eroor-demo/order/ED-4F88?k=abc',
    );
  });

  it('orderStatusPath omits the query for tokenless legacy orders', () => {
    expect(orderStatusPath('eroor-demo', { code: 'ED-4F88', accessToken: '' })).toBe(
      '/s/eroor-demo/order/ED-4F88',
    );
  });
});
