import { describe, expect, it } from 'vitest';
import { goLiveMessage, goLiveState, storefrontAccess } from '@/lib/go-live';

const TODAY = '2026-12-23';

describe('goLiveState', () => {
  it('is not live until a number is checked', () => {
    expect(goLiveState(null, TODAY)).toEqual({ stage: 'no_number', live: false });
    expect(goLiveState({ status: 'checking' }, TODAY)).toEqual({ stage: 'checking', live: false });
    expect(goLiveState({ status: 'pending' }, TODAY)).toEqual({ stage: 'review', live: false });
    expect(goLiveState({ status: 'rejected' }, TODAY)).toEqual({ stage: 'rejected', live: false });
  });

  it('is live once checked, including numbers that never end', () => {
    expect(goLiveState({ status: 'approved', validTill: '2028-03-31' }, TODAY)).toEqual({ stage: 'live', live: true });
    expect(goLiveState({ status: 'approved' }, TODAY)).toEqual({ stage: 'live', live: true });
  });

  it('warns 30 days before the end, still live, and pauses once it has passed', () => {
    expect(goLiveState({ status: 'approved', validTill: '2027-01-22' }, TODAY)).toEqual({
      stage: 'expiring',
      live: true,
      daysLeft: 30,
    });
    expect(goLiveState({ status: 'approved', validTill: '2027-01-23' }, TODAY).stage).toBe('live');
    // Valid through the end of its last day.
    expect(goLiveState({ status: 'approved', validTill: TODAY }, TODAY)).toMatchObject({ stage: 'expiring', live: true, daysLeft: 0 });
    expect(goLiveState({ status: 'approved', validTill: '2026-12-22' }, TODAY)).toEqual({ stage: 'expired', live: false });
  });
});

describe('goLiveMessage', () => {
  it('asks for the number when skipped, and says nothing once live', () => {
    expect(goLiveMessage({ stage: 'no_number', live: false }, null)).toMatchObject({
      title: 'Add your FSSAI number to go live',
      action: 'Add FSSAI number',
    });
    expect(goLiveMessage({ stage: 'live', live: true }, null)).toBeNull();
  });

  it('gives the reason when a number was sent back, and the date when it runs out', () => {
    expect(goLiveMessage({ stage: 'rejected', live: false }, { rejectReason: 'The name does not match.' })?.body).toContain(
      'The name does not match.',
    );
    const soon = goLiveMessage({ stage: 'expiring', live: true, daysLeft: 1 }, { validTill: '2026-12-24' });
    expect(soon?.title).toBe('Your FSSAI number runs out in 1 day');
    expect(soon?.body).toContain('24 Dec 2026');
  });

  it('has nothing for the baker to do while we check', () => {
    expect(goLiveMessage({ stage: 'checking', live: false }, null)?.action).toBeNull();
    expect(goLiveMessage({ stage: 'review', live: false }, null)?.action).toBeNull();
  });
});

describe('storefrontAccess', () => {
  it('opens a checked shop to everyone, and an unchecked one only to its own staff', () => {
    expect(storefrontAccess({ liveMode: true, verified: true, isStaff: false })).toBe('open');
    expect(storefrontAccess({ liveMode: true, verified: false, isStaff: true })).toBe('owner_preview');
    expect(storefrontAccess({ liveMode: true, verified: false, isStaff: false })).toBe('closed');
  });

  it('keeps practice-mode sample shops open', () => {
    expect(storefrontAccess({ liveMode: false, verified: false, isStaff: false })).toBe('open');
  });
});
