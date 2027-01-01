import type { DeliveryBand, LatLng, ShopConfig } from '@/lib/types';

/**
 * Delivery by distance. A baker marks their shop's spot on a map and sets distance bands
 * ("up to 3 km ₹40"); the last band is the furthest they deliver. The customer drops a pin for
 * the delivery address, and the fee comes from the band the distance falls in. Pure and
 * client-safe: the checkout shows the same number the server charges.
 */

/** Straight-line distance times this stands in for road distance (bends, bridges, one-ways). */
export const ROAD_FACTOR = 1.4;

/** At most this many bands per shop. */
export const MAX_DELIVERY_BANDS = 4;

/** A band may reach at most this far (km). */
export const MAX_DELIVERY_KM = 50;

/** Earth's mean radius in km, for the haversine formula. */
const EARTH_RADIUS_KM = 6371.0088;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** True for a finite latitude/longitude pair on Earth. */
export function isLatLng(value: unknown): value is LatLng {
  if (!value || typeof value !== 'object') return false;
  const { lat, lng } = value as Record<string, unknown>;
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

/** Great-circle ("as the crow flies") distance in km. */
export function straightLineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The delivery distance used for fees: straight line × ROAD_FACTOR, to one decimal place. */
export function deliveryKm(shop: LatLng, drop: LatLng): number {
  return Math.round(straightLineKm(shop, drop) * ROAD_FACTOR * 10) / 10;
}

/** Bands from nearest to furthest; bad rows are dropped. */
export function sortedBands(bands: DeliveryBand[] | undefined): DeliveryBand[] {
  return [...(bands ?? [])]
    .filter((b) => Number.isFinite(b.upToKm) && b.upToKm > 0 && Number.isInteger(b.feePaise) && b.feePaise >= 0)
    .sort((a, b) => a.upToKm - b.upToKm);
}

/** How far the shop delivers (km), or undefined when it has no distance bands. */
export function maxDeliveryKm(config: Pick<ShopConfig, 'deliveryBands'>): number | undefined {
  const bands = sortedBands(config.deliveryBands);
  return bands.length ? bands[bands.length - 1].upToKm : undefined;
}

/**
 * How a shop handles delivery:
 * - `distance`: shop spot + bands, fee worked out from the customer's pin.
 * - `baker_quote`: the baker confirms each delivery fee (their switch is on, or an older shop
 *   with named areas has not set its spot yet). A spot with bands still limits how far.
 * - `none`: pickup only.
 */
export type DeliveryMode = 'distance' | 'baker_quote' | 'none';

type DeliveryConfig = Pick<
  ShopConfig,
  'location' | 'deliveryBands' | 'deliveryZones' | 'deliveryFeeByBaker' | 'freeDeliveryAbovePaise'
>;

export function deliveryModeFor(config: DeliveryConfig): DeliveryMode {
  const hasArea = isLatLng(config.location) && sortedBands(config.deliveryBands).length > 0;
  if (hasArea) return config.deliveryFeeByBaker ? 'baker_quote' : 'distance';
  if (config.deliveryFeeByBaker || (config.deliveryZones ?? []).length > 0) return 'baker_quote';
  return 'none';
}

/** True when the shop offers delivery at all. */
export function offersDelivery(config: DeliveryConfig): boolean {
  return deliveryModeFor(config) !== 'none';
}

/** True when the checkout must ask for a map pin (the shop has a spot to measure from). */
export function needsDeliveryPin(config: DeliveryConfig): boolean {
  return offersDelivery(config) && isLatLng(config.location);
}

export type DeliveryQuote =
  /** Fee set by distance. */
  | { kind: 'fee'; feePaise: number; distanceKm: number; free: boolean }
  /** The baker will confirm the fee. */
  | { kind: 'pending'; distanceKm?: number }
  /** Too far for this shop. */
  | { kind: 'outside'; distanceKm: number; maxKm: number }
  /** The customer has not dropped a pin yet. */
  | { kind: 'needs_pin' }
  /** Pickup only shop. */
  | { kind: 'unavailable' };

/**
 * The delivery fee for a pin. Free delivery above an amount is checked against the items total.
 * Never throws; the caller turns a non-fee quote into a message or a rejection.
 */
export function quoteDelivery(
  config: DeliveryConfig,
  params: { pin?: LatLng; subtotalPaise: number },
): DeliveryQuote {
  const mode = deliveryModeFor(config);
  if (mode === 'none') return { kind: 'unavailable' };

  const shopSpot = isLatLng(config.location) ? config.location : undefined;
  if (!shopSpot) return { kind: 'pending' };
  if (!isLatLng(params.pin)) return { kind: 'needs_pin' };

  const distanceKm = deliveryKm(shopSpot, params.pin);
  const bands = sortedBands(config.deliveryBands);
  const maxKm = bands.length ? bands[bands.length - 1].upToKm : undefined;
  if (maxKm !== undefined && distanceKm > maxKm) return { kind: 'outside', distanceKm, maxKm };
  if (mode === 'baker_quote' || !bands.length) return { kind: 'pending', distanceKm };

  const band = bands.find((b) => distanceKm <= b.upToKm) ?? bands[bands.length - 1];
  const freeAbove = config.freeDeliveryAbovePaise;
  const free = freeAbove !== undefined && freeAbove > 0 && params.subtotalPaise >= freeAbove;
  return { kind: 'fee', feePaise: free ? 0 : band.feePaise, distanceKm, free };
}

/** "3.2 km" with one decimal. */
export function formatKm(km: number): string {
  return `${(Math.round(km * 10) / 10).toLocaleString('en-IN', { maximumFractionDigits: 1 })} km`;
}

/** A Google Maps link for a spot, for the baker's order card and WhatsApp copy. */
export function mapsLinkFor(spot: LatLng): string {
  return `https://www.google.com/maps/search/?api=1&query=${spot.lat.toFixed(6)},${spot.lng.toFixed(6)}`;
}

/** The starting bands offered to a new baker (they can change every one). */
export const STARTER_BANDS: Omit<DeliveryBand, 'id'>[] = [
  { upToKm: 3, feePaise: 4000 },
  { upToKm: 6, feePaise: 7000 },
  { upToKm: 10, feePaise: 10000 },
];

/** Gives bands stable ids (band-1, band-2, …) in distance order. */
export function withBandIds(bands: Omit<DeliveryBand, 'id'>[]): DeliveryBand[] {
  return [...bands].sort((a, b) => a.upToKm - b.upToKm).map((b, i) => ({ id: `band-${i + 1}`, ...b }));
}

/** Problem with a set of bands in plain words, or null when they are fine. */
export function bandsProblem(bands: Omit<DeliveryBand, 'id'>[]): string | null {
  if (bands.length > MAX_DELIVERY_BANDS) return `Add up to ${MAX_DELIVERY_BANDS} distance bands`;
  const seen = new Set<number>();
  for (const b of bands) {
    if (!Number.isFinite(b.upToKm) || b.upToKm <= 0) return 'Each band needs a distance above 0 km';
    if (b.upToKm > MAX_DELIVERY_KM) return `Bands can reach up to ${MAX_DELIVERY_KM} km`;
    if (!Number.isInteger(b.feePaise) || b.feePaise < 0) return 'Each band needs a fee of ₹0 or more';
    if (seen.has(b.upToKm)) return 'Two bands have the same distance';
    seen.add(b.upToKm);
  }
  return null;
}
