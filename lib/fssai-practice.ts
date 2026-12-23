import type { BakerFacts, FssaiRecord } from '@/lib/fssai-match';

// The practice check service: no account, no money, no network. It answers from the number's
// last four digits so every path can be tried on a preview and in tests. It is never used in
// production (see verifierFromEnv), because it would approve any number.
//
//   ends in 0000  -> no such number on FSSAI's record
//   ends in 1111  -> record found but expired
//   ends in 2222  -> record found, in someone else's name
//   ends in 3333  -> record found in Thrissur (still approved: the address isn't a condition)
//   ends in 9999  -> the service is down (try again later)
//   anything else -> active record in the shop's name and area: approved

export const PRACTICE_NUMBERS = {
  notFound: '0000',
  expired: '1111',
  otherName: '2222',
  otherPlace: '3333',
  serviceDown: '9999',
} as const;

/** Thrown when the check service can't answer right now (down, slow, out of credit). */
export class VerifierUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VerifierUnavailableError';
  }
}

export interface FssaiVerifier {
  /** Short id saved with each result, e.g. "attestr" or "practice". */
  id: string;
  /**
   * Looks the number up on FSSAI's record. null = no such number. Throws
   * VerifierUnavailableError when the service can't answer. `baker` is used only by the practice
   * service, to make up a matching record; real services ignore it.
   */
  lookup(fssaiNumber: string, baker: BakerFacts): Promise<FssaiRecord | null>;
}

export const practiceVerifier: FssaiVerifier = {
  id: 'practice',
  async lookup(fssaiNumber, baker) {
    const end = fssaiNumber.slice(-4);
    if (end === PRACTICE_NUMBERS.serviceDown) throw new VerifierUnavailableError('Practice service is down for this number.');
    if (end === PRACTICE_NUMBERS.notFound) return null;
    const name = end === PRACTICE_NUMBERS.otherName ? 'Practice Someone Else' : baker.names.find((n) => n.trim()) ?? 'Practice Baker';
    const inThrissur = end === PRACTICE_NUMBERS.otherPlace;
    const pinCode = inThrissur ? '680001' : baker.pinCode || '682030';
    return {
      name,
      address: inThrissur ? 'Practice Street, Thrissur, Kerala' : `Practice Street, ${baker.area || 'Kochi'}, Ernakulam, Kerala`,
      pinCode,
      district: inThrissur ? 'Thrissur' : 'Ernakulam',
      state: 'Kerala',
      status: end === PRACTICE_NUMBERS.expired ? 'expired' : 'active',
      statusText: end === PRACTICE_NUMBERS.expired ? 'Expired (practice)' : 'Registration issued (practice)',
    };
  },
};
