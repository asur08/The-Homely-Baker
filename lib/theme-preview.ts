import { THEME_IDS } from '@/lib/themes';
import type { ThemePresetName } from '@/lib/types';

/** Cookie set by /themes/try/<id>: shows a demo shop in another design. */
export const PREVIEW_THEME_COOKIE = 'preview_theme';

/** The design to preview, or null. Only demo shops in demo mode can be previewed. */
export function previewTheme(value: string | undefined, opts: { live: boolean }): ThemePresetName | null {
  if (opts.live || !value) return null;
  return (THEME_IDS as string[]).includes(value) ? (value as ThemePresetName) : null;
}
