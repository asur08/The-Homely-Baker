import type { ShopConfig } from '@/lib/types';

/**
 * Pitch template: "Your Bakery" (candy look, patisserie menu).
 *
 * Every value marked REPLACE is a placeholder. When a baker signs up, copy this folder to
 * `tenants/<their-slug>/` and fill in their real details. The menu in `products.ts` is sample
 * data that shows off all 4 order styles; swap it for the baker's real menu and prices.
 */
export const config: ShopConfig = {
  id: 'shop-your-bakery', // REPLACE: `shop-<slug>`
  slug: 'your-bakery', // REPLACE: lowercase web address name, e.g. `rosies-cakes`
  name: 'Your Bakery', // REPLACE: bakery name
  monogram: 'YB', // REPLACE: 2–3 letters shown in the badge and preloader
  since: 2021, // REPLACE: year the bakery started (or delete the line)
  cityCode: 'KOCHI · IN', // REPLACE: area shown in the preloader
  tagline: 'Boutique macarons, cheesecakes, cinnamon rolls & custom cakes, baked to order in Kochi', // REPLACE
  orderPrefix: 'YB', // REPLACE: 2–4 capital letters at the start of order codes
  themePreset: 'candy',
  themeOverrides: {
    primary: '#F4DCE2',
    ink: '#3B2118',
    cream: '#FAF3E8',
    butter: '#F3DFC1',
    accent: '#A64467',
    success: '#2F7A54',
  },
  displayFont: 'Gluten',
  preloader: { enabled: true, bites: true },
  transition: 'box',
  sections: [
    'preloader',
    'hero',
    'deals',
    'occasions',
    'boxes',
    'signatures',
    'howItWorks',
    'appLinks',
    'social',
    'contact',
    'finalCta',
  ],
  deals: [
    {
      title: 'Assorted Box of 6 · ₹720*',
      text: 'Mix Milo Biscoff mini cheesecakes, macarons & blondies—reserve before you head over.',
    },
    {
      title: 'Pickup from our kitchen or Kochi delivery',
      text: 'Collect from our counter, or book a scheduled delivery slot across Kochi.',
    },
    {
      title: 'Custom celebration cakes',
      text: 'Share theme photos & guest count—quick WhatsApp quotes directly with the kitchen.',
      href: 'custom',
    },
  ],
  // REPLACE: add `googleRating: { value, count }` and `googlePlaceId` from the baker's real
  // Google listing. Left out here so the template never shows made-up reviews.
  whatsapp: '919000000002', // REPLACE: WhatsApp Business number, `91` + 10 digits
  upiId: 'yourbakery.demo@upi', // REPLACE: the baker's UPI ID
  upiName: 'Your Bakery (Demo)', // REPLACE: name shown in UPI apps
  fssai: 'FSSAI Reg. (Demo Placeholder — Add on Onboarding)', // REPLACE: FSSAI number
  address: 'Shop address goes here, Kochi, Kerala', // REPLACE: full pickup address
  area: 'Kochi', // REPLACE: neighbourhood, e.g. `Panampilly Nagar`
  mapsUrl: 'https://maps.google.com/?q=Kochi', // REPLACE: Google Maps link to the shop
  hours: 'Every day, 10:30 AM – 8:00 PM', // REPLACE
  instagram: '@yourbakery.demo', // REPLACE: Instagram handle
  swiggyUrl: 'https://www.swiggy.com', // REPLACE or delete: Swiggy listing
  zomatoUrl: 'https://www.zomato.com', // REPLACE or delete: Zomato listing
  defaultOffers: [
    {
      id: 'offer-cinnamon-batch',
      title: 'Warm Blueberry Cinnamon Rolls fresh out till 4 PM',
      badge: 'fresh-batch',
      ctaLabel: 'Reserve now',
      targetPath: 'menu?category=rolls',
      promoCode: 'WARMBATCH',
      active: true,
      showInHero: true,
    },
    {
      id: 'offer-box-six',
      title: 'Assorted Box of 6 · Milo Biscoff & Macarons ₹720*',
      badge: 'combo',
      ctaLabel: 'Build box',
      targetPath: 'menu?box=treat-box&size=6',
      active: true,
      showInHero: true,
    },
    {
      id: 'offer-custom-cake',
      title: 'Custom celebration cakes · Direct WhatsApp quotes today',
      badge: 'limited',
      ctaLabel: 'Share inspo',
      targetPath: 'custom',
      active: true,
      showInHero: true,
    },
  ],
  // REPLACE: the baker's own rules. Times are in IST; money is in paise (₹500 = 50000).
  sameDayCutoff: '11:00',
  closedDays: [],
  bookingWindowDays: 14,
  customLeadDays: 3,
  minDeliveryOrderPaise: 50000,
  // REPLACE: distance bands work for any baker; swap for neighbourhood names if they prefer.
  deliveryZones: [
    { id: 'within-5km', label: 'Within 5 km', feePaise: 4000 },
    { id: '5-to-10km', label: '5–10 km', feePaise: 7000 },
    { id: '10-to-15km', label: '10–15 km', feePaise: 9500 },
  ],
  slots: [
    { id: 'morning', label: '11:00 AM – 1:30 PM', capacity: 8 },
    { id: 'afternoon', label: '2:00 PM – 5:00 PM', capacity: 10 },
    { id: 'evening', label: '5:00 PM – 7:45 PM', capacity: 10 },
  ],
  occasions: [
    { id: 'birthday', label: 'Birthday', description: 'Milo Biscoff mousse cakes & designer bakes' },
    { id: 'tea-time', label: 'Tea-time', description: 'Blueberry cinnamon rolls & specialty pairings' },
    { id: 'gift-boxes', label: 'Gift boxes', description: 'Build a custom cheesecake & macaron box' },
    { id: 'custom-cake', label: 'Custom cake', description: 'Weddings, baptisms & bespoke celebrations' },
  ],
  categories: [
    { id: 'boxes', label: 'Macarons, Cheesecakes & Blondies' },
    { id: 'rolls', label: 'Cinnamon Rolls & Brownies' },
    { id: 'cakes', label: 'Mousse & Celebration Cakes' },
    { id: 'custom', label: 'Custom Designer Cakes' },
  ],
  boxes: [
    {
      id: 'treat-box',
      name: 'Patisserie Treat Box',
      group: 'treat-box',
      slotShape: 'circle',
      sizes: [
        { size: 4, label: 'The little box · 4', pricePaise: 52000 },
        { size: 6, label: 'The everyday box · 6', pricePaise: 72000 },
        { size: 12, label: 'The celebration box · 12', pricePaise: 138000 },
      ],
    },
  ],
};
