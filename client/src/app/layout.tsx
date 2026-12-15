import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AppPreferencesProvider } from '@/components/AppPreferencesProvider';
import { Navbar } from '@/components/Navbar';
import { LegalDisclaimer } from '@/components/LegalDisclaimer';
import { FloatingContact } from '@/components/FloatingContact';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'AM Boost Service | Facebook, YouTube & TikTok Ad Boost Agency',
  description:
    'AM Boost Service (এএম বুস্ট সার্ভিস) — Leading Facebook post & ad boosting agency alongside YouTube Boost, TikTok Boost, Facebook Followers, and Paid Group Promotions with live Ads Manager tracking.',
  keywords: [
    'AM Boost Service',
    'এএম বুস্ট সার্ভিস',
    'Facebook Boost Agency',
    'Facebook Ads Boost Bangladesh',
    'YouTube Video Boost',
    'TikTok Boost',
    'Facebook Followers',
    'Paid Group Promotion',
  ],
  openGraph: {
    title: 'AM Boost Service | Facebook, YouTube & TikTok Ad Boost Agency',
    description:
      'Launch targeted Facebook, YouTube, and TikTok boost campaigns with Meta Ads Manager-style audience targeting, bKash/Nagad/Rocket/Binance payment verification, and live tracking.',
    type: 'website',
    siteName: 'AM Boost Service',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100">
        <AppPreferencesProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <FloatingContact />
          <LegalDisclaimer />
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
