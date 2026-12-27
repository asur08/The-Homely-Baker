// The owner's names that the automatic FSSAI match may use: only what a sign-in provider such as
// Google put on its own record (identity_data). The user can change user_metadata freely through
// Supabase, so a name there proves nothing (security audit, 26 Dec 2026, findings 5 and 15).

interface IdentityLike {
  provider?: string;
  identity_data?: Record<string, unknown> | null;
}

export function ownerNamesFromUser(user: { identities?: IdentityLike[] | null } | null | undefined): string[] {
  const names: string[] = [];
  for (const identity of user?.identities ?? []) {
    if (!identity || identity.provider === 'email' || identity.provider === 'phone') continue;
    for (const key of ['full_name', 'name']) {
      const value = identity.identity_data?.[key];
      if (typeof value === 'string' && value.trim()) names.push(value.trim());
    }
  }
  return [...new Set(names)];
}
