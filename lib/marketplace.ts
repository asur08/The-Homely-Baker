import { BRAND_NAME } from '@/lib/brand';
import { formatDayDate } from '@/lib/format';
import { addDaysToDateString, calculateEarliestDates, toIstDateString } from '@/lib/lead-time';
import { normalizeSlug } from '@/lib/slug';
import type {
  DisplayFontName,
  OrderStyle,
  Product,
  ProductShape,
  ShopConfig,
  ThemePresetName,
} from '@/lib/types';

export const KOCHI_LOCALITIES = [
  { id: 'eroor-tripunithura', label: 'Eroor / Tripunithura', keywords: ['eroor', 'tripunithura', 'thrippunithura'] },
  { id: 'kakkanad', label: 'Kakkanad', keywords: ['kakkanad', 'infopark', 'vazhakkala'] },
  { id: 'panampilly-nagar', label: 'Panampilly Nagar', keywords: ['panampilly', 'vyttila', 'kadavanthra', 'maradu'] },
  { id: 'edappally', label: 'Edappally', keywords: ['edappally', 'palarivattom', 'kalamassery'] },
  { id: 'fort-kochi', label: 'Fort Kochi', keywords: ['fort kochi', 'mattancherry', 'willingdon'] },
  { id: 'aluva', label: 'Aluva', keywords: ['aluva', 'angamaly'] },
] as const;

export const CURATED_OCCASIONS = [
  { id: 'birthday', label: 'Birthday' },
  { id: 'anniversary', label: 'Anniversary' },
  { id: 'tea-time', label: 'Tea-time' },
  { id: 'gift-boxes', label: 'Gift boxes' },
  { id: 'office', label: 'Office & team' },
  { id: 'custom-cake', label: 'Custom cake' },
] as const;

export interface MarketplaceFeaturedItem {
  id: string;
  name: string;
  pricePaise: number;
  unit: string;
  shape: ProductShape;
  bg: string;
  image?: string;
  eggless: boolean;
  veg: boolean;
  orderStyle: OrderStyle;
  category: string;
  occasions: string[];
}

export interface MarketplaceShopSummary {
  id: string;
  slug: string;
  name: string;
  monogram?: string;
  tagline: string;
  area: string;
  localityId: string;
  localityLabel: string;
  themePreset: ThemePresetName;
  displayFont: DisplayFontName;
  fssaiVerified: boolean;
  googleRating?: { value: number; count: number };
  takingOrders: boolean;
  hasDelivery: boolean;
  deliveryZoneLabels: string[];
  minDeliveryOrderPaise: number;
  occasions: { id: string; label: string }[];
  specialties: string[];
  hasCustomCakes: boolean;
  isEgglessKitchen: boolean;
  hasEgglessOptions: boolean;
  isVegKitchen: boolean;
  startingPricePaise: number | null;
  earliestDate: string | null;
  earliestSlotLabel: string;
  openToday: boolean;
  featuredProducts: MarketplaceFeaturedItem[];
  searchCorpus: string;
}

export interface MarketplaceFilters {
  query?: string;
  locality?: string;
  occasion?: string;
  egglessOnly?: boolean;
  strictEggless?: boolean;
  openTodayOnly?: boolean;
  customCakesOnly?: boolean;
}

/** Normalizes a baker's typed area (or explicit hub) into a clean Kochi locality filter value. */
export function normalizeLocality(area: string, explicitLocality?: string): { id: string; label: string } {
  const explicit = explicitLocality?.trim().toLowerCase();
  if (explicit) {
    const byExplicit = KOCHI_LOCALITIES.find(
      (loc) => loc.id === explicit || loc.label.toLowerCase() === explicit || loc.keywords.some((k) => explicit.includes(k)),
    );
    if (byExplicit) return { id: byExplicit.id, label: byExplicit.label };
  }
  const lower = area.toLowerCase();
  const matched = KOCHI_LOCALITIES.find((loc) => loc.keywords.some((k) => lower.includes(k)));
  if (matched) return { id: matched.id, label: matched.label };
  return { id: normalizeSlug(area) || 'kochi', label: area.trim() || 'Kochi' };
}

function resolveEarliestLabel(
  takingOrders: boolean,
  earliestDate: string | null,
  now: Date,
): { openToday: boolean; earliestSlotLabel: string } {
  if (!takingOrders) return { openToday: false, earliestSlotLabel: 'Paused right now' };
  if (!earliestDate) return { openToday: false, earliestSlotLabel: 'Check menu for slots' };
  const todayIst = toIstDateString(now);
  if (earliestDate === todayIst) return { openToday: true, earliestSlotLabel: 'Earliest slot: Today' };
  if (earliestDate === addDaysToDateString(todayIst, 1)) {
    return { openToday: false, earliestSlotLabel: 'Earliest slot: Tomorrow' };
  }
  return { openToday: false, earliestSlotLabel: `Pre-order for ${formatDayDate(earliestDate)}` };
}

function collectOccasions(config: ShopConfig, activeProducts: Product[]): { id: string; label: string }[] {
  const byId = new Map<string, string>();
  for (const occ of config.occasions) byId.set(occ.id, occ.label);
  for (const product of activeProducts) {
    for (const occId of product.occasions) {
      if (!byId.has(occId)) {
        const curated = CURATED_OCCASIONS.find((c) => c.id === occId);
        byId.set(occId, curated?.label ?? occId.replace(/-/g, ' '));
      }
    }
  }
  return [...byId.entries()].map(([id, label]) => ({ id, label }));
}

/** Builds a public `/explore` summary card from a shop's config, active products, and pause state. */
export function buildMarketplaceSummary({
  config,
  products,
  takingOrders,
  fssaiVerified,
  now = new Date(),
}: {
  config: ShopConfig;
  products: Product[];
  takingOrders: boolean;
  /**
   * True only when a platform admin approved the shop's FSSAI number (live mode passes the
   * database's answer). Left out only for demo shops, whose sample number stands in for it.
   */
  fssaiVerified?: boolean;
  now?: Date;
}): MarketplaceShopSummary | null {
  if (config.listedInDirectory === false) return null;

  const activeProducts = products
    .filter((p) => p.active)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort - b.sort);

  const priced = activeProducts.filter((p) => p.pricePaise > 0);
  const startingPricePaise = priced.length > 0 ? Math.min(...priced.map((p) => p.pricePaise)) : null;

  const featuredProducts: MarketplaceFeaturedItem[] = activeProducts.slice(0, 3).map((p) => ({
    id: p.id,
    name: p.name,
    pricePaise: p.pricePaise,
    unit: p.unit,
    shape: p.shape,
    bg: p.bg,
    ...(p.image ? { image: p.image } : {}),
    eggless: p.eggless,
    veg: p.veg,
    orderStyle: p.orderStyle,
    category: p.category,
    occasions: p.occasions,
  }));

  const locality = normalizeLocality(config.area, config.locality);
  const lead = calculateEarliestDates({ config, products: activeProducts, lines: [], now });
  const earliestDate = takingOrders ? lead.earliestDate : null;
  const { openToday, earliestSlotLabel } = resolveEarliestLabel(takingOrders, earliestDate, now);

  const categoryLabels = new Map(config.categories.map((c) => [c.id, c.label]));
  const derivedSpecialties = [...new Set(activeProducts.map((p) => categoryLabels.get(p.category)).filter(Boolean) as string[])].slice(0, 3);
  const specialties = config.specialties?.length ? config.specialties : derivedSpecialties;
  const occasions = collectOccasions(config, activeProducts);
  const deliveryZoneLabels = config.deliveryZones.map((z) => z.label);
  const hasCustomCakes =
    activeProducts.some((p) => p.orderStyle === 'enquiry') || occasions.some((o) => o.id === 'custom-cake');
  const isEgglessKitchen = activeProducts.length > 0 && activeProducts.every((p) => p.eggless);
  const hasEgglessOptions = activeProducts.some((p) => p.eggless);
  const isVegKitchen = activeProducts.length > 0 && activeProducts.every((p) => p.veg);

  const searchCorpus = [
    config.name,
    config.tagline,
    config.area,
    locality.label,
    ...deliveryZoneLabels,
    ...specialties,
    ...occasions.map((o) => o.label),
    ...activeProducts.flatMap((p) => [p.name, p.tagline, ...p.tags]),
  ]
    .join(' ')
    .toLowerCase();

  return {
    id: config.id,
    slug: config.slug,
    name: config.name,
    ...(config.monogram ? { monogram: config.monogram } : {}),
    tagline: config.tagline,
    area: config.area,
    localityId: locality.id,
    localityLabel: locality.label,
    themePreset: config.themePreset,
    displayFont: config.displayFont,
    fssaiVerified: fssaiVerified ?? Boolean(config.fssai.trim()),
    ...(config.googleRating ? { googleRating: config.googleRating } : {}),
    takingOrders,
    hasDelivery: config.deliveryZones.length > 0,
    deliveryZoneLabels,
    minDeliveryOrderPaise: config.minDeliveryOrderPaise,
    occasions,
    specialties,
    hasCustomCakes,
    isEgglessKitchen,
    hasEgglessOptions,
    isVegKitchen,
    startingPricePaise,
    earliestDate,
    earliestSlotLabel,
    openToday,
    featuredProducts,
    searchCorpus,
  };
}

/** Filters marketplace shops by Kochi locality, occasion, dietary flags, availability, and search query. */
export function filterMarketplaceShops(
  shops: MarketplaceShopSummary[],
  filters: MarketplaceFilters,
): MarketplaceShopSummary[] {
  const query = filters.query?.trim().toLowerCase() ?? '';
  const locality = filters.locality && filters.locality !== 'all' ? filters.locality : null;
  const occasion = filters.occasion && filters.occasion !== 'all' ? filters.occasion : null;

  return shops.filter((shop) => {
    if (locality && shop.localityId !== locality) return false;
    if (occasion) {
      const hasOccasion =
        shop.occasions.some((o) => o.id === occasion) ||
        (occasion === 'custom-cake' && shop.hasCustomCakes);
      if (!hasOccasion) return false;
    }
    if (filters.egglessOnly) {
      if (filters.strictEggless ? !shop.isEgglessKitchen : !shop.hasEgglessOptions) return false;
    }
    if (filters.openTodayOnly && !shop.openToday) return false;
    if (filters.customCakesOnly && !shop.hasCustomCakes) return false;
    if (query && !shop.searchCorpus.includes(query)) return false;
    return true;
  });
}

/** Builds dynamic SEO title and description for `/explore` query routes. */
export function buildExploreMetadata(params: { area?: string; occasion?: string; eggless?: string }) {
  const locality = params.area && params.area !== 'all' ? KOCHI_LOCALITIES.find((l) => l.id === params.area)?.label : null;
  const occasion =
    params.occasion && params.occasion !== 'all'
      ? CURATED_OCCASIONS.find((o) => o.id === params.occasion)?.label
      : null;
  const egglessPrefix = params.eggless === '1' || params.eggless === 'true' ? 'Eggless ' : '';
  const subject = occasion ? `${egglessPrefix}${occasion} Cakes & Bakes` : `${egglessPrefix}Kochi Home Bakers`;
  const place = locality ? `in ${locality}, Kochi` : 'across Kochi';

  return {
    title: `${subject} ${place} — ${BRAND_NAME}`,
    description: `Browse verified ${subject.toLowerCase()} ${place}. Pre-order fresh batches or request custom cakes directly from local kitchens.`,
  };
}
