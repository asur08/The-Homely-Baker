import { describe, expect, it } from 'vitest';
import { initialWizardState, type WizardState } from '@/components/signup/wizard-state';
import { emptyProductDraft } from '@/components/signup/SimpleProductFields';
import {
  PREVIEW_NAME_STANDIN,
  PREVIEW_SLUG_STANDIN,
  previewChange,
  previewFromWizard,
} from '@/components/signup/preview-draft';

const filled = (): WizardState => ({
  ...initialWizardState(),
  shopName: 'Amma Cakes ',
  slug: 'amma-cakes',
  slugStatus: 'free',
  whatsapp: '98470 12345',
  upiId: 'amma@okbank',
  fssai: '1234 5678 9012 34',
  area: 'Kakkanad',
  delivery: {
    offersDelivery: true,
    location: { lat: 10.0159, lng: 76.3419 },
    bands: [
      { kmText: '3', feeText: '40' },
      { kmText: ' ', feeText: '' },
    ],
    feeByBaker: false,
    maxKmText: '10',
    freeAboveText: '',
  },
  products: [
    { ...emptyProductDraft(), name: 'Plum cake', priceText: '650', eggless: true },
    { ...emptyProductDraft(), name: '', priceText: '100' },
    { ...emptyProductDraft(), name: 'Wedding cake', priceText: 'abc', orderStyle: 'enquiry' },
  ],
  themePreset: 'porcelain',
});

describe('previewFromWizard', () => {
  it('shows friendly stand-ins before anything is typed', () => {
    const p = previewFromWizard(initialWizardState(), 0);
    expect(p).toMatchObject({
      name: PREVIEW_NAME_STANDIN,
      named: false,
      slug: PREVIEW_SLUG_STANDIN,
      linkFree: false,
      area: null,
      whatsapp: false,
      upi: false,
      fssai: false,
      cutoff: null,
      hours: null,
      zones: [],
      items: [],
      themePreset: 'verbena',
    });
  });

  it('turns typed answers into the shop, in integer paise', () => {
    const p = previewFromWizard(filled(), 5);
    expect(p.name).toBe('Amma Cakes');
    expect(p.named).toBe(true);
    expect(p.linkFree).toBe(true);
    expect(p.whatsapp).toBe(true);
    expect(p.upi).toBe(true);
    expect(p.fssai).toBe(true);
    expect(p.cutoff).toBe('Order by 6:00 PM for same-day');
    expect(p.hours).toMatch(/10:00 AM/);
    expect(p.zones).toEqual(['Up to 3 km ₹40']);
    expect(p.themePreset).toBe('porcelain');
    expect(p.items).toEqual([
      expect.objectContaining({ name: 'Plum cake', pricePaise: 65000, eggless: true, enquiry: false }),
      expect.objectContaining({ name: 'Wedding cake', pricePaise: null, enquiry: true }),
    ]);
  });

  it('keeps later parts hidden until the baker reaches their step', () => {
    const atStart = previewFromWizard(filled(), 0);
    expect(atStart.whatsapp).toBe(false);
    expect(atStart.fssai).toBe(false);
    expect(atStart.cutoff).toBeNull();
    expect(atStart.zones).toEqual([]);
    const atContact = previewFromWizard(filled(), 1);
    expect(atContact.whatsapp).toBe(true);
    expect(atContact.fssai).toBe(false);
  });

  it('ignores half-typed contact details', () => {
    const p = previewFromWizard({ ...filled(), whatsapp: '98470', upiId: 'amma@', fssai: '123' }, 5);
    expect(p.whatsapp).toBe(false);
    expect(p.upi).toBe(false);
    expect(p.fssai).toBe(false);
  });
});

describe('previewChange', () => {
  it('names the newest thing that appeared', () => {
    const before = previewFromWizard(initialWizardState(), 0);
    expect(previewChange(null, before)).toBeNull();
    expect(previewChange(before, previewFromWizard({ ...initialWizardState(), shopName: 'Amma' }, 0))).toBe(
      'Your shop has a name',
    );
    expect(previewChange(before, { ...before, themePreset: 'velvet' })).toBe('New look on your shop');
    const withItem = previewFromWizard(filled(), 4);
    expect(previewChange({ ...withItem, items: [] }, withItem)).toBe('Wedding cake is on your menu');
    expect(previewChange(withItem, withItem)).toBeNull();
  });
});
