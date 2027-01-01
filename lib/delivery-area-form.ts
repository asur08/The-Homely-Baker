import { bandsProblem, isLatLng, sortedBands, STARTER_BANDS, withBandIds } from '@/lib/delivery';
import { feeToPaise } from '@/lib/money-input';
import type { DeliveryBand, LatLng, ShopConfig } from '@/lib/types';

/** One distance band as a baker types it. */
export interface BandRow {
  kmText: string;
  feeText: string;
}

/** The delivery part of sign-up and Settings, as typed. */
export interface DeliveryAreaDraft {
  offersDelivery: boolean;
  /** The kitchen's spot on the map. */
  location?: LatLng;
  bands: BandRow[];
  /** "I'll confirm the fee": only how far matters, in km. */
  feeByBaker: boolean;
  maxKmText: string;
  /** Free delivery at or above this items total (₹, optional). */
  freeAboveText: string;
}

/** What the draft saves into the shop's config. */
export type DeliveryAreaConfig = Pick<
  ShopConfig,
  'location' | 'deliveryBands' | 'deliveryFeeByBaker' | 'freeDeliveryAbovePaise' | 'deliveryZones'
>;

const rupees = (paise: number) => String(paise / 100);

const starterRows = (): BandRow[] =>
  STARTER_BANDS.map((b) => ({ kmText: String(b.upToKm), feeText: rupees(b.feePaise) }));

/** A new baker's starting point: pickup only, with starter bands ready if they turn delivery on. */
export function emptyDeliveryArea(): DeliveryAreaDraft {
  return { offersDelivery: false, bands: starterRows(), feeByBaker: false, maxKmText: '10', freeAboveText: '' };
}

/** The draft for a saved shop. An older shop with named areas shows as "I'll confirm the fee". */
export function deliveryAreaFromShop(shop: ShopConfig): DeliveryAreaDraft {
  const bands = sortedBands(shop.deliveryBands);
  const legacy = bands.length === 0 && shop.deliveryZones.length > 0;
  const feeByBaker = shop.deliveryFeeByBaker === true || legacy;
  return {
    offersDelivery: bands.length > 0 || shop.deliveryFeeByBaker === true || legacy,
    location: isLatLng(shop.location) ? shop.location : undefined,
    bands: bands.length && !feeByBaker ? bands.map((b) => ({ kmText: String(b.upToKm), feeText: rupees(b.feePaise) })) : starterRows(),
    feeByBaker,
    maxKmText: bands.length ? String(bands[bands.length - 1].upToKm) : '10',
    freeAboveText: shop.freeDeliveryAbovePaise ? rupees(shop.freeDeliveryAbovePaise) : '',
  };
}

function parseKm(text: string): number | null {
  const km = Number(text.replace(/km/i, '').trim());
  return Number.isFinite(km) && km > 0 ? Math.round(km * 10) / 10 : null;
}

/**
 * The saved delivery settings, or the first problem in plain words. `legacyZones` are an older
 * shop's named areas: kept (fee confirmed by the baker) until the baker marks their spot.
 */
export function parseDeliveryArea(
  d: DeliveryAreaDraft,
  legacyZones: ShopConfig['deliveryZones'] = [],
): { area: DeliveryAreaConfig } | { error: string } {
  const location = isLatLng(d.location) ? d.location : undefined;
  if (!d.offersDelivery) {
    return { area: { location, deliveryBands: [], deliveryFeeByBaker: false, freeDeliveryAbovePaise: undefined, deliveryZones: [] } };
  }
  if (!location) {
    if (d.feeByBaker && legacyZones.length > 0) {
      return { area: { location, deliveryBands: [], deliveryFeeByBaker: true, freeDeliveryAbovePaise: undefined, deliveryZones: legacyZones } };
    }
    return { error: 'Mark your kitchen on the map to offer delivery' };
  }

  let bands: DeliveryBand[];
  if (d.feeByBaker) {
    const km = parseKm(d.maxKmText);
    if (km === null) return { error: 'Enter how far you deliver, in km' };
    bands = withBandIds([{ upToKm: km, feePaise: 0 }]);
  } else {
    const rows: Omit<DeliveryBand, 'id'>[] = [];
    for (const [i, row] of d.bands.entries()) {
      if (!row.kmText.trim() && !row.feeText.trim()) continue;
      const km = parseKm(row.kmText);
      if (km === null) return { error: `Band ${i + 1}: enter the distance in km` };
      const fee = feeToPaise(row.feeText);
      if ('error' in fee) return { error: `Band ${i + 1}: ${fee.error}` };
      rows.push({ upToKm: km, feePaise: fee.paise });
    }
    if (rows.length === 0) return { error: 'Add at least one distance band' };
    const problem = bandsProblem(rows);
    if (problem) return { error: problem };
    bands = withBandIds(rows);
  }

  let freeDeliveryAbovePaise: number | undefined;
  if (!d.feeByBaker && d.freeAboveText.trim()) {
    const free = feeToPaise(d.freeAboveText);
    if ('error' in free) return { error: `Free delivery above: ${free.error}` };
    freeDeliveryAbovePaise = free.paise > 0 ? free.paise : undefined;
  }

  return {
    area: { location, deliveryBands: bands, deliveryFeeByBaker: d.feeByBaker, freeDeliveryAbovePaise, deliveryZones: [] },
  };
}
