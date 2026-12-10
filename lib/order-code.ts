// Excludes visually ambiguous characters: 0, O, 1, I, L
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 4;
const MAX_ATTEMPTS = 100;

function randomAlphabetChar(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(1);
    globalThis.crypto.getRandomValues(bytes);
    return CODE_ALPHABET[bytes[0] % CODE_ALPHABET.length];
  }
  return CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
}

/**
 * Generates an unambiguous order code (e.g. "ED-4F88") avoiding 0/O/1/I/L
 * and checking against an optional set of existing codes.
 */
export function generateOrderCode(prefix: string, existingCodes?: Set<string>): string {
  const cleanPrefix = prefix.trim().toUpperCase();
  if (!cleanPrefix) {
    throw new Error('Order code prefix is required');
  }

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let suffix = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
      suffix += randomAlphabetChar();
    }
    const candidate = `${cleanPrefix}-${suffix}`;
    if (!existingCodes || !existingCodes.has(candidate)) {
      return candidate;
    }
  }

  throw new Error('Failed to generate a unique order code');
}

/**
 * Generates a secret order access token: 24 random bytes as 32 base64url chars.
 * Customer order links carry it as `?k=<token>`.
 */
export function generateAccessToken(): string {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_');
}
