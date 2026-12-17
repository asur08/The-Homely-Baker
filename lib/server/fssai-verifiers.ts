import type { FssaiRecord, FssaiRecordStatus } from '@/lib/fssai-match';
import { practiceVerifier, VerifierUnavailableError, type FssaiVerifier } from '@/lib/fssai-practice';

// Which check service the server uses, chosen by settings (environment variables), so the
// service can be swapped without touching the rest:
//
//   FSSAI_VERIFY_PROVIDER=attestr   + ATTESTR_AUTH_TOKEN   (Attestr's FSSAI licence check)
//   FSSAI_VERIFY_PROVIDER=practice  (made-up answers; refused on the production site)
//   not set                         (no automatic check: every number waits for the admin, as before)
//
// Another service (Eko, Surepass, ...) is one more adapter here with the same `lookup`.

type Env = Record<string, string | undefined>;

const TIMEOUT_MS = 8000;

/** Turns a service's own status words into ours. */
export function statusFromText(active: boolean | undefined, text: string | undefined): FssaiRecordStatus {
  const t = (text ?? '').toLowerCase();
  if (t.includes('expir')) return 'expired';
  if (t.includes('suspend')) return 'suspended';
  if (t.includes('cancel') || t.includes('surrender') || t.includes('revok')) return 'cancelled';
  if (active === true) return 'active';
  return 'unknown';
}

interface AttestrAnswer {
  valid?: boolean;
  message?: string | null;
  status?: string | null;
  active?: boolean | null;
  entity?: string | null;
  address?: string | null;
  zip?: string | number | null;
  state?: string | null;
}

/** Attestr's answer as our record (null when it found no such number). */
export function recordFromAttestr(answer: AttestrAnswer): FssaiRecord | null {
  if (!answer.valid || !answer.entity) return null;
  const zip = answer.zip === null || answer.zip === undefined ? '' : String(answer.zip);
  return {
    name: answer.entity,
    ...(answer.address ? { address: answer.address } : {}),
    ...(/^\d{6}$/.test(zip) ? { pinCode: zip } : {}),
    ...(answer.state ? { state: answer.state } : {}),
    status: statusFromText(answer.active ?? undefined, answer.status ?? undefined),
    ...(answer.status ? { statusText: answer.status } : {}),
  };
}

/**
 * Attestr FSSAI licence check (attestr.developerhub.io, "FSSAI License Check API"):
 * POST https://api.attestr.com/api/v1/public/checkx/fssai, Basic auth token, body {"reg": number}.
 * Written from Attestr's public docs; not yet tried with a real account.
 */
export function attestrVerifier(authToken: string, fetchFn: typeof fetch = fetch): FssaiVerifier {
  return {
    id: 'attestr',
    async lookup(fssaiNumber) {
      let response: Response;
      try {
        response = await fetchFn('https://api.attestr.com/api/v1/public/checkx/fssai', {
          method: 'POST',
          headers: { Authorization: `Basic ${authToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ reg: fssaiNumber }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch (error) {
        throw new VerifierUnavailableError(`Attestr did not answer: ${error instanceof Error ? error.message : String(error)}`);
      }
      const body = (await response.json().catch(() => null)) as (AttestrAnswer & { code?: number }) | null;
      if (!response.ok || !body) {
        // 401/403 = key or account problem, 400 code 4005 = out of credit, 429 = limits, 5xx = down.
        // All of these mean "ask again later / tell the admin", never "this number is fake".
        throw new VerifierUnavailableError(`Attestr answered ${response.status}${body?.code ? ` (code ${body.code})` : ''}.`);
      }
      return recordFromAttestr(body);
    },
  };
}

/** The service to use, or null for "no automatic check" (manual review only). */
export function verifierFromEnv(env: Env = process.env, fetchFn: typeof fetch = fetch): FssaiVerifier | null {
  const provider = env.FSSAI_VERIFY_PROVIDER?.trim().toLowerCase();
  if (provider === 'attestr') {
    const token = env.ATTESTR_AUTH_TOKEN?.trim();
    return token ? attestrVerifier(token, fetchFn) : null;
  }
  if (provider === 'practice') {
    // Never on the real site: it would approve any number.
    return env.VERCEL_ENV === 'production' ? null : practiceVerifier;
  }
  return null;
}
