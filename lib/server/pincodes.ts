import 'server-only';
import { straightLineKm } from '@/lib/delivery';
import { PINCODE_CENTROIDS } from '@/lib/server/pincode-centroids';
import type { LatLng } from '@/lib/types';

/**
 * Middle points of Indian pincodes, for checking a delivery pin against the typed pincode.
 * A pincode can span a few km, so only a big gap is worth showing the baker.
 */

/** A pin further than this from its pincode's middle point is flagged to the baker. */
export const PINCODE_MISMATCH_KM = 8;

let table: Map<string, LatLng> | null = null;

function centroids(): Map<string, LatLng> {
  if (table) return table;
  table = new Map();
  for (const entry of PINCODE_CENTROIDS.split('|')) {
    const [pin, lat, lng] = entry.split(',');
    table.set(pin, { lat: Number(lat) / 1000, lng: Number(lng) / 1000 });
  }
  return table;
}

/** The middle point of a pincode, or undefined when the list has none. */
export function pincodeCentroid(pincode: string): LatLng | undefined {
  return centroids().get(pincode.trim());
}

/**
 * How far (km, one decimal) the pin is from the pincode's middle point when that is more than
 * PINCODE_MISMATCH_KM; undefined when they agree or either is unknown.
 */
export function pincodeOffKm(pincode: string | undefined, pin: LatLng | undefined): number | undefined {
  if (!pincode || !pin) return undefined;
  const centre = pincodeCentroid(pincode);
  if (!centre) return undefined;
  const km = straightLineKm(centre, pin);
  return km > PINCODE_MISMATCH_KM ? Math.round(km * 10) / 10 : undefined;
}
