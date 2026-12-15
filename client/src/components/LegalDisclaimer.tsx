'use client';

import { AlertTriangle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { usePreferences } from './AppPreferencesProvider';

export function DisclaimerBanner({ className = '' }: { className?: string }) {
  const { lang } = usePreferences();

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100 sm:text-sm ${className}`}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      <div className="space-y-1.5">
        {lang === 'bn' ? (
          <p>
            <strong>বিজ্ঞপ্তি (Notice):</strong> AM Boost Service (এএম বুস্ট সার্ভিস) শুধুমাত্র একটি
            পেইড অ্যাডভারটাইজিং এবং প্রমোশন এজেন্সি হিসেবে কাজ করে। ক্লায়েন্টরা তাদের সাবমিট করা
            কনটেন্ট, চাকরির বিজ্ঞপ্তি (Job Offer) বা যেকোনো প্রমোশনের জন্য শতভাগ (১০০%) দায়ী থাকবেন।
            বুস্ট করা কনটেন্টের কারণে সৃষ্ট কোনো আইনি জটিলতা, অ্যাকাউন্ট রেস্ট্রিকশন বা প্ল্যাটফর্ম নীতিমালা
            ভঙ্গের জন্য AM Boost Service কর্তৃপক্ষ কোনোভাবেই দায়ী থাকবে না।
          </p>
        ) : (
          <p>
            <strong>Notice:</strong> AM Boost Service (এএম বুস্ট সার্ভিস) operates strictly as a
            paid advertising and promotion agency. Clients are 100% responsible for the content, job
            offers, or promotions they submit. AM Boost Service holds zero liability for any legal
            issues, account restrictions, or platform policy violations resulting from boosted content.
          </p>
        )}
      </div>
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
              'Facebook Boost · YouTube Boost · TikTok Boost · FB Followers · Group Promotion',
              'ফেসবুক বুস্ট · ইউটিউব বুস্ট · টিকটক বুস্ট · ফেসবুক ফলোয়ার · গ্রুপ প্রমোশন'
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
