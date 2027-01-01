import type { LatLng } from '@/lib/types';

// Pins around the Eroor demo shop's spot (tenants/eroor-demo, 9.9605, 76.3305) for delivery tests.
/** About 0.7 km by road estimate: first band, ₹40. */
export const NEAR_PIN: LatLng = { lat: 9.9650, lng: 76.3305 };
/** About 4.7 km by road estimate: second band, ₹70. */
export const MID_PIN: LatLng = { lat: 9.9905, lng: 76.3305 };
/** Mumbai: far outside the 10 km range. */
export const FAR_PIN: LatLng = { lat: 19.076, lng: 72.8777 };
/** Eroor's pincode. */
export const NEAR_PINCODE = '682306';
