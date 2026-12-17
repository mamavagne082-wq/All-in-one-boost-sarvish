'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { DEFAULT_SETTINGS, fetchSettings } from '@/lib/api';
import { BrandLogo } from './BrandLogo';
import { usePreferences } from './AppPreferencesProvider';

export function DisclaimerBanner({ className = '' }: { className?: string }) {
  const [noticeText, setNoticeText] = useState(DEFAULT_SETTINGS.disclaimerNotice || '');

  useEffect(() => {
    let cancelled = false;
    const loadNotice = () => {
      fetchSettings()
        .then((res) => {
          if (!cancelled && res.settings?.disclaimerNotice) {
            setNoticeText(res.settings.disclaimerNotice);
          }
        })
        .catch(() => {});
    };
    loadNotice();
    window.addEventListener('am-settings-updated', loadNotice);
    return () => {
      cancelled = true;
      window.removeEventListener('am-settings-updated', loadNotice);
    };
  }, []);

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100 sm:text-sm ${className}`}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      <p className="font-medium">{noticeText}</p>
    </div>
  );
}

export function LegalDisclaimer() {
  const { bi } = usePreferences();

  return (
    <footer className="border-t border-slate-800 bg-slate-950/95 text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo />
          <div className="text-xs text-slate-400">
            {bi(
              'Facebook Boost · YouTube Boost · TikTok Boost · FB Followers · Animation Reels',
              'ফেসবুক বুস্ট · ইউটিউব বুস্ট · টিকটক বুস্ট · ফেসবুক ফলোয়ার · অ্যানিমেশন রিলস'
            )}
          </div>
        </div>
        <DisclaimerBanner />
        <div className="flex flex-col items-start justify-between gap-2 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            &copy; 2026 AM Boost Service (এএম বুস্ট সার্ভিস).{' '}
            {bi('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।')}
          </p>
          <p>
            {bi(
              'Accepted Payments: bKash · Nagad · Rocket · Binance Pay',
              'গৃহীত পেমেন্ট মাধ্যম: বিকাশ · নগদ · রকেট · বাইন্যান্স পে'
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
