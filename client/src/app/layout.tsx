import type { Metadata } from 'next';
import { Hind_Siliguri, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AppPreferencesProvider } from '@/components/AppPreferencesProvider';
import { AppShell } from '@/components/AppShell';
import { LegalDisclaimer } from '@/components/LegalDisclaimer';
import { FloatingContact } from '@/components/FloatingContact';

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
      className={`${jakartaSans.variable} ${hindSiliguri.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0c0f14] text-[#f3f5f8]">
        <AppPreferencesProvider>
          <AppShell footer={<LegalDisclaimer />}>{children}</AppShell>
          <FloatingContact />
        </AppPreferencesProvider>
      </body>
    </html>
  );
}
