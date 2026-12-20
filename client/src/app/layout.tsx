import type { Metadata, Viewport } from 'next';
import { Hind_Siliguri, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AppPreferencesProvider } from '@/components/AppPreferencesProvider';
import { AppShell } from '@/components/AppShell';
import { LegalDisclaimer } from '@/components/LegalDisclaimer';
import { FloatingContact } from '@/components/FloatingContact';
import { PwaInstallPrompt } from '@/components/PwaInstallPrompt';

const jakartaSans = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const hindSiliguri = Hind_Siliguri({
  variable: '--font-hind',
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  'https://all-in-one-boost-sarvish.alaminislam3829.workers.dev';

export const viewport: Viewport = {
  themeColor: '#2563eb',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  manifest: '/manifest.json',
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
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
  },
  openGraph: {
    title: 'AM Boost Service | Facebook, YouTube & TikTok Ad Boost Agency',
    description:
      'Launch targeted Facebook, YouTube, and TikTok boost campaigns with Meta Ads Manager-style audience targeting, bKash/Nagad/Rocket/Binance payment verification, and live tracking.',
    type: 'website',
    siteName: 'AM Boost Service',
    images: [
      {
        url: '/og-banner.png',
        width: 1200,
        height: 630,
        alt: 'AM Boost Service — Facebook, YouTube & TikTok Ad Boost Agency',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AM Boost Service | Facebook, YouTube & TikTok Ad Boost Agency',
    description:
      'Targeted Facebook Ads, YouTube & TikTok Boosts, 1K–20K+ Page Followers & Live Tracking.',
    images: ['/og-banner.png'],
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
      className={`${jakartaSans.variable} ${hindSiliguri.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0c0f14] text-[#f3f5f8]">
        <AppPreferencesProvider>
          <AppShell footer={<LegalDisclaimer />}>{children}</AppShell>
          <FloatingContact />
          <PwaInstallPrompt />
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
