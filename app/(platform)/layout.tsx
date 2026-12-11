import localFont from 'next/font/local';

// The platform's own two faces (DESIGN.md): Baloo Chettan 2 for headings, Noto Sans Malayalam for text.
// Both are kept in ./fonts (SIL Open Font License) instead of being fetched from Google Fonts at
// build time, because that download sometimes fails and stops the whole build.
// Each face comes as a small English file (preloaded) and a Malayalam file that the browser only
// fetches when Malayalam letters are on the page.
const balooLatin = localFont({
  src: './fonts/baloo-chettan-2-800-latin.woff2',
  weight: '800',
  variable: '--font-baloo-latin',
  display: 'swap',
});
const balooMalayalam = localFont({
  src: './fonts/baloo-chettan-2-800-malayalam.woff2',
  weight: '800',
  variable: '--font-baloo-ml',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const notoLatin = localFont({
  src: './fonts/noto-sans-malayalam-latin.woff2',
  weight: '400 600',
  variable: '--font-noto-latin',
  display: 'swap',
});
const notoMalayalam = localFont({
  src: './fonts/noto-sans-malayalam-malayalam.woff2',
  weight: '400 600',
  variable: '--font-noto-ml',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});

const fontVars = [balooLatin, balooMalayalam, notoLatin, notoMalayalam].map((f) => f.variable).join(' ');

/** One shared look for the landing page, sign-up, login, designs and legal pages. */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-platform className={`${fontVars} min-h-screen bg-paper font-sans text-sign`}>
      {children}
    </div>
  );
}
