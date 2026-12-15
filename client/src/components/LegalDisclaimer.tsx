import { AlertTriangle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function DisclaimerBanner({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100 sm:text-sm ${className}`}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      <p>
        <strong>Notice:</strong> AM Boost Service (এএম বুস্ট সার্ভিস) operates strictly as a paid
        advertising and promotion agency. Clients are 100% responsible for the content, job
        offers, or promotions they submit. AM Boost Service holds zero liability for any legal
        issues, account restrictions, or platform policy violations resulting from boosted content.
      </p>
    </div>
  );
}

export function LegalDisclaimer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950/95 text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandLogo />
          <div className="text-xs text-slate-400">
            Facebook Boost · YouTube Boost · TikTok Boost · FB Followers · Group Promotion
          </div>
        </div>
        <DisclaimerBanner />
        <div className="flex flex-col items-start justify-between gap-2 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; 2026 AM Boost Service (এএম বুস্ট সার্ভিস). All rights reserved.</p>
          <p>Accepted Payments: bKash · Nagad · Rocket · Binance Pay</p>
        </div>
      </div>
    </footer>
  );
}
