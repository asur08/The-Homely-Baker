import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '{PLATFORM} — Kochi Bakery Pre-Order Platform',
  description: 'Commission-free pre-orders for Kochi bakeries and destination cafés.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
