// Automatic FSSAI check, step 2: compare what a verification service says about a number with
// what we know about the baker. Pure functions, used on the server and in practice mode.
//
// We approve on the spot when the record is active and the name on it is close to the shop's
// name or the owner's own name. The address is not a condition, so bakers anywhere can open
// fast; it is still shown to the admin beside the record. Anything else goes to the admin page
// with the reason, so a person decides. A wrong "no" only costs the admin
// a look; a wrong "yes" would put someone else's number on a shop, so we lean towards "no".

/** What a verification service told us about one FSSAI number. */
export interface FssaiRecord {
  /** Name of the business or person the number was issued to. */
  name: string;
  address?: string;
  pinCode?: string;
  district?: string;
  state?: string;
  status: FssaiRecordStatus;
  /** `YYYY-MM-DD`; missing when the service doesn't say, or the registration never ends. */
  validTill?: string;
  /** The service's own words for the status, shown to the admin. */
  statusText?: string;
}

export type FssaiRecordStatus = 'active' | 'expired' | 'suspended' | 'cancelled' | 'unknown';

/** What we know about the baker, to compare with the record. */
export interface BakerFacts {
  /** The shop's name and the owner's account name(s). */
  names: string[];
  /**
   * The names the baker can't change at will (the owner's name on their Google account). When an
   * approval matched only the shop name, the admin gets it on a look-later list.
   */
  trustedNames?: string[];
  /** PIN code the baker typed with their number, if any. */
  pinCode?: string;
  /** The shop's area as typed at sign-up, e.g. "Kakkanad". */
  area?: string;
}

/**
 * Where shops can be for now: Kochi, in Ernakulam district. PIN codes there start with 682 or
 * 683. The worldwide plan replaces this with a per-country rules table.
 */
export const SHOP_REGION = {
  names: ['ernakulam', 'kochi', 'cochin'],
  pinPrefixes: ['682', '683'],
} as const;

export interface MatchResult {
  approve: boolean;
  /** Plain-English reasons it can't be approved automatically (empty when approved). */
  problems: string[];
  nameMatches: boolean;
  placeMatches: boolean;
}

// Words that say nothing about who someone is: titles, company words and bakery words.
// "Asha's Cakes" and "Ravi Cakes" must not match on "cakes".
const IGNORED = new Set([
  'mr', 'mrs', 'ms', 'smt', 'shri', 'sri', 'dr', 'm', 's',
  'pvt', 'private', 'ltd', 'limited', 'llp', 'co', 'company', 'enterprises', 'enterprise', 'traders',
  'and', 'the', 'of', 'by',
  'bakery', 'bakers', 'baker', 'bakes', 'bake', 'bakehouse', 'baking', 'cakes', 'cake', 'cakery',
  'kitchen', 'home', 'homemade', 'homebaker', 'foods', 'food', 'sweets', 'treats', 'cafe', 'house',
  'studio', 'delights', 'delight', 'store', 'shop', 'confectionery', 'patisserie', 'desserts', 'cookies',
]);

/** Lower-case word list without punctuation, possessives or generic words. */
export function nameTokens(name: string): string[] {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]s\b/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0 && !IGNORED.has(t));
}

/** Edit distance, stopping early past 2 (we only care about 0, 1 or "more"). */
function closeEnough(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  // One edit apart (a typo, or "Mathew" / "Matthew").
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/**
 * True when two names are close: at least one real word (3+ letters) in common, and at least half
 * of the shorter name's words found in the other, counting an initial ("K") as matching a word
 * that starts with it. Spacing doesn't matter ("Sweet Tooth" = "SWEETTOOTH").
 */
export function namesMatch(a: string, b: string): boolean {
  const ta = nameTokens(a);
  const tb = nameTokens(b);
  if (ta.length === 0 || tb.length === 0) return false;
  if (ta.join('') === tb.join('') && ta.join('').length >= 4) return true;
  const [short, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  let strong = 0;
  let found = 0;
  for (const t of short) {
    if (t.length === 1) {
      if (long.some((w) => w.startsWith(t))) found++;
      continue;
    }
    if (long.some((w) => closeEnough(t, w))) {
      found++;
      if (t.length >= 3) strong++;
    }
  }
  return strong >= 1 && found * 2 >= short.length;
}

const digits = (s: string | undefined) => (s ?? '').replace(/\D/g, '');

/** True when the record's place fits the shop: same PIN, or in the shop's district. */
export function placeMatches(record: FssaiRecord, baker: BakerFacts): boolean {
  const recordPin = digits(record.pinCode);
  const bakerPin = digits(baker.pinCode);
  if (bakerPin.length === 6 && recordPin.length === 6) return bakerPin === recordPin;
  const text = [record.district, record.address].filter(Boolean).join(' ').toLowerCase();
  if (SHOP_REGION.names.some((n) => text.includes(n))) return true;
  if (recordPin.length === 6 && SHOP_REGION.pinPrefixes.some((p) => recordPin.startsWith(p))) return true;
  const area = (baker.area ?? '').trim().toLowerCase();
  return area.length >= 3 && text.includes(area);
}

const STATUS_WORDS: Record<Exclude<FssaiRecordStatus, 'active'>, string> = {
  expired: 'expired',
  suspended: 'suspended',
  cancelled: 'cancelled',
  unknown: 'not active',
};

/** The decision for one record. `today` is the IST date `YYYY-MM-DD`. */
export function matchRecord(record: FssaiRecord, baker: BakerFacts, today: string): MatchResult {
  const problems: string[] = [];
  if (record.status !== 'active') {
    problems.push(`FSSAI's record shows this number as ${STATUS_WORDS[record.status]}.`);
  } else if (record.validTill && record.validTill < today) {
    problems.push(`FSSAI's record shows this number ran out on ${record.validTill}.`);
  }
  const nameOk = baker.names.some((n) => n.trim() && namesMatch(n, record.name));
  if (!nameOk) problems.push(`The name on FSSAI's record (${record.name}) doesn't look like the shop's or owner's name.`);
  // For the admin's information only: where the record is doesn't block an approval.
  const placeOk = placeMatches(record, baker);
  return { approve: problems.length === 0, problems, nameMatches: nameOk, placeMatches: placeOk };
}
