import type { Lang } from '@/lib/i18n/dictionary';

export const LANG_COOKIE = 'lang';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Anything other than "ml" means English. */
export const parseLang = (value: string | undefined | null): Lang => (value === 'ml' ? 'ml' : 'en');

/** The `document.cookie` string that remembers the choice for a year. */
export const langCookie = (lang: Lang): string =>
  `${LANG_COOKIE}=${lang}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
