import type React from 'react';
import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';
import './globals.css';

export const metadata: Metadata = {
  title: 'Fee Manager Dashboard',
  description: 'Fee Manager Dashboard',
  generator: 'v0.dev',
};

const nunito = Nunito({
  variable: '--font-nunito',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='en' className='dark'>
      <body className={nunito.className}>{children}</body>
    </html>
  );
}
