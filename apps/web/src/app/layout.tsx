import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
