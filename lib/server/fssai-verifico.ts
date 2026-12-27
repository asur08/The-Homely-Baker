import type { FssaiRecord } from '@/lib/fssai-match';
import { VerifierUnavailableError, type FssaiVerifier } from '@/lib/fssai-practice';
import { statusFromText } from '@/lib/server/fssai-verifiers-shared';

// The Verifico FSSAI check (theverifico.com, "FSSAI License Verification API"):
// POST https://api.theverifico.com/api/v1/verify/fssai, header X-API-Key, body {"fssai_number": "..."}.
// About ₹5 a check, failed checks free, 10 free checks at sign-up (their page, Dec 21).
//
// Written from Verifico's public pages, which show the request and the field names but no full
// sample answer or error list, so the reading below is forgiving. Not yet tried with a real key:
// test it on the preview with a real number before it goes live.
// Dec 23: one real check (Anand, in Verifico's dashboard) used 5 credits, sent no active flag and no
// dates, and said "License Issued"; the reading below handles that shape.

const URL = 'https://api.theverifico.com/api/v1/verify/fssai';
const TIMEOUT_MS = 8000;

interface VerificoData {
  fssai_number?: string | null;
  company_name?: string | null;
  full_name?: string | null;
  license_category_name?: string | null;
  expiry_date?: string | null;
  status_desc?: string | null;
  license_active_flag?: boolean | string | number | null;
  address?: unknown;
  state_name?: string | null;
}

interface VerificoAnswer {
  success?: boolean;
  message?: string | null;
  error?: string | null;
  verification_data?: VerificoData | null;
}

/** `YYYY-MM-DD` from the date shapes FSSAI records use, or undefined. */
export function isoDate(value: string | null | undefined): string | undefined {
  const v = (value ?? '').trim();
  const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (ymd) return `${ymd[1]}-${ymd[2]}-${ymd[3]}`;
  const dmy = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(v);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return undefined;
}

function activeFlag(flag: VerificoData['license_active_flag'], text: string): boolean | undefined {
  if (typeof flag === 'boolean') return flag;
  if (typeof flag === 'number') return flag === 1;
  if (typeof flag === 'string' && flag.trim()) return /^(y|yes|true|1|active)$/i.test(flag.trim());
  // No flag (Verifico often sends null): go by the words. "Active", "License Issued" and
  // "Registration Issued" count; "Inactive", "Not Active", "Not Issued", "Rejected" or "Pending"
  // never do (audit finding 17). Expired, cancelled and so on are caught later.
  if (/\b(not|non|in)[\s-]*(active|issued)\b|\binactive\b|reject|pending|refus|withdraw|under\s+process/i.test(text)) {
    return false;
  }
  return /\b(active|issued)\b/i.test(text) ? true : undefined;
}

function addressText(address: unknown): string | undefined {
  if (typeof address === 'string') return address.trim() || undefined;
  if (address && typeof address === 'object') {
    const parts = Object.values(address).filter((p) => typeof p === 'string' && p.trim());
    return parts.length ? parts.join(', ') : undefined;
  }
  return undefined;
}

/** Verifico's answer as our record (null when it has no such number). */
export function recordFromVerifico(answer: VerificoAnswer): FssaiRecord | null {
  const data = answer.success ? answer.verification_data : null;
  const name = (data?.company_name || data?.full_name || '').trim();
  if (!data || !name) return null;
  const text = (data.status_desc ?? '').trim();
  const address = addressText(data.address);
  const pinCode = address?.match(/\b(\d{6})\b(?!.*\b\d{6}\b)/)?.[1];
  const validTill = isoDate(data.expiry_date);
  const state = data.state_name?.trim();
  return {
    name,
    ...(address ? { address } : {}),
    ...(pinCode ? { pinCode } : {}),
    ...(state ? { state } : {}),
    status: statusFromText(activeFlag(data.license_active_flag, text), text),
    ...(text ? { statusText: text } : {}),
    ...(validTill ? { validTill } : {}),
  };
}

// Only these words count as "FSSAI has no such number". Anything else that goes wrong (key,
// credit, limits, FSSAI's own site down) means "ask again later", never "this number is fake".
const NO_RECORD = /no (record|data|match)|not found|does not exist|invalid fssai/i;

export function verificoVerifier(apiKey: string, fetchFn: typeof fetch = fetch): FssaiVerifier {
  return {
    id: 'verifico',
    async lookup(fssaiNumber) {
      let response: Response;
      try {
        response = await fetchFn(URL, {
          method: 'POST',
          headers: { 'X-API-Key': apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fssai_number: fssaiNumber, get_license_active_flag: true }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch (error) {
        throw new VerifierUnavailableError(`Verifico did not answer: ${error instanceof Error ? error.message : String(error)}`);
      }
      const body = (await response.json().catch(() => null)) as VerificoAnswer | null;
      if (body?.success && response.ok) return recordFromVerifico(body);
      const said = `${body?.message ?? ''} ${body?.error ?? ''}`.trim();
      if (body && [200, 404, 422].includes(response.status) && NO_RECORD.test(said)) return null;
      throw new VerifierUnavailableError(`Verifico answered ${response.status}${said ? `: ${said.slice(0, 120)}` : ''}.`);
    },
  };
}
