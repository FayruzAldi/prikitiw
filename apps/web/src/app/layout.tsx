import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ECE8E0',
};

export const metadata: Metadata = {
  title: 'RekonGuard — Agen Auditor Rekonsiliasi & Sengketa Dana | Tim prikitiw',
  description:
    'Agen AI kolaboratif dengan Physical-Truth Human-in-the-Loop Approval Gate untuk mendeteksi kebocoran dana marketplace sebelum batas SLA 7–14 hari habis.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-dvh antialiased selection:bg-[#C4421A]/20 selection:text-[#221A15]">
        {children}
      </body>
    </html>
  );
}
