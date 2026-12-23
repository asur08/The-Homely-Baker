'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { ThemePresetName } from '@/lib/types';
import './theme-art.css';

const ArtThemeContext = createContext<ThemePresetName | null>(null);

/** Tells the drawings below which shop design is showing (the theme preview cookie included). */
export function ArtThemeProvider({ id, children }: { id: ThemePresetName; children: ReactNode }) {
  return <ArtThemeContext.Provider value={id}>{children}</ArtThemeContext.Provider>;
}

/** The design id the page is drawn in, or null outside a shop. */
export function useArtTheme(): ThemePresetName | null {
  return useContext(ArtThemeContext);
}
