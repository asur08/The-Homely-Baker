import { POLICY_PRESETS, type SignupInput } from '@/lib/schemas';

/** A complete, valid sign-up with placeholder details only. */
export const validSignup: SignupInput = {
  shopName: 'Amma Cakes',
  slug: 'ammas-cakes',
  whatsapp: '098470 12345',
  upiId: 'placeholder.baker@upi',
  fssai: '21234567890123',
  area: 'Kakkanad',
  themePreset: 'rosewater',
  customLeadDays: 2,
  closedDays: [1],
  sameDayCutoff: '12:00',
  slots: [
    { label: 'Morning', capacity: 5 },
    { label: 'Evening', capacity: 5 },
  ],
  location: { lat: 10.0159, lng: 76.3419 },
  deliveryBands: [{ upToKm: 5, feePaise: 5000 }],
  products: [
    { name: 'Plum Cake', pricePaise: 65000, category: 'cakes', shape: 'round', bg: '#F4DCE2', eggless: false, veg: false, orderStyle: 'simple' },
    { name: 'Brownies', description: 'Box of 6', pricePaise: 45000, category: 'bakes', shape: 'square', bg: '#E9D5C0', eggless: true, veg: true, orderStyle: 'simple' },
    { name: 'Plum Cake', pricePaise: 120000, category: 'cakes', shape: 'tall', bg: '#FFFFFF', eggless: false, veg: false, orderStyle: 'enquiry' },
  ],
  policy: POLICY_PRESETS[1],
};
