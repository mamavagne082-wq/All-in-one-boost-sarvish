'use client';

import Link from 'next/link';
import { usePreferences } from './AppPreferencesProvider';

interface BrandLogoProps {
  compact?: boolean;
  href?: string;
}

export function BrandLogo({ compact = false, href = '/' }: BrandLogoProps) {
  const { bi } = usePreferences();

  return (
    <Link href={href} className="group inline-flex shrink-0 items-center gap-2.5 text-white">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1877F2] ring-1 ring-white/15 transition-colors group-hover:bg-[#166FE5]">
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="h-6 w-6">
          <path
            d="M5.5 23L10.2 9.5H13.4L16 17.6L18.6 9.5H21.8L26.5 23H23.1L20.1 13.8L17.2 23H14.8L11.9 13.8L8.9 23H5.5Z"
            fill="#FFFFFF"
          />
          <rect x="6" y="25.2" width="20" height="2" rx="1" fill="#BFDBFE" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <span className="block text-[15px] font-bold tracking-tight text-white">
            AM Boost <span className="font-medium text-slate-400">Service</span>
          </span>
          <span className="mt-1 block text-[11px] font-medium text-slate-400">
            {bi('এএম বুস্ট সার্ভিস · Media Agency', 'এএম বুস্ট সার্ভিস · মিডিয়া এজেন্সি')}
          </span>
        </div>
      )}
    </Link>
  );
}
