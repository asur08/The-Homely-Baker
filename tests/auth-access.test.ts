import { describe, expect, it } from 'vitest';
import { resolveKitchenAccess } from '@/lib/auth/access';

describe('resolveKitchenAccess', () => {
  it('allows anyone in demo mode', () => {
    expect(resolveKitchenAccess({ mode: 'demo', userId: null, isStaff: false })).toBe('allow');
  });
  it('asks for login in live mode without a user', () => {
    expect(resolveKitchenAccess({ mode: 'live', userId: null, isStaff: false })).toBe('login');
  });
  it('forbids non-staff in live mode', () => {
    expect(resolveKitchenAccess({ mode: 'live', userId: 'u1', isStaff: false })).toBe('forbidden');
  });
  it('allows staff in live mode', () => {
    expect(resolveKitchenAccess({ mode: 'live', userId: 'u1', isStaff: true })).toBe('allow');
  });
});

describe('needsSessionRefresh', () => {
  it('matches login, sign-up and kitchen paths only', async () => {
    const { needsSessionRefresh } = await import('@/lib/auth/middleware-session');
    expect(needsSessionRefresh('/login')).toBe(true);
    expect(needsSessionRefresh('/signup')).toBe(true);
    expect(needsSessionRefresh('/api/signup/slug')).toBe(true);
    expect(needsSessionRefresh('/s/candy-demo/kitchen')).toBe(true);
    expect(needsSessionRefresh('/s/candy-demo/menu')).toBe(false);
    expect(needsSessionRefresh('/loginx')).toBe(false);
  });
});
