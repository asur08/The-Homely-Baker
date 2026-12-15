import { describe, expect, it } from 'vitest';
import { resolveKitchenAccess } from '@/lib/auth/access';

describe('resolveKitchenAccess', () => {
  it('allows anyone in demo mode', () => {
    expect(resolveKitchenAccess({ mode: 'demo', userId: null, isStaff: false })).toBe('allow');
  });
  it('asks for login in live mode without a user', () => {
    expect(resolveKitchenAccess({ mode: 'live', userId: null, isStaff: false })).toBe('login');
  });
  it('resolveKitchenAccess forbids non-staff', () => {
    expect(resolveKitchenAccess({ mode: 'live', userId: 'u1', isStaff: false })).toBe('forbidden');
  });
  it('allows staff in live mode', () => {
    expect(resolveKitchenAccess({ mode: 'live', userId: 'u1', isStaff: true })).toBe('allow');
  });
});
