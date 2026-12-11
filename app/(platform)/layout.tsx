import { Baloo_Chettan_2, Noto_Sans_Malayalam } from 'next/font/google';

// The platform's own two faces (DESIGN.md). Both are made for Malayalam as well as English.
// Shop fonts live in the root layout and are not preloaded, so they don't load here.
const baloo = Baloo_Chettan_2({ subsets: ['latin'], weight: '800', variable: '--font-baloo', display: 'swap' });
const noto = Noto_Sans_Malayalam({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-noto-ml', display: 'swap' });

/** One shared look for the landing page, sign-up, login, designs and legal pages. */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-platform className={`${baloo.variable} ${noto.variable} min-h-screen bg-paper font-sans text-sign`}>
      {children}
    </div>
  );
}
