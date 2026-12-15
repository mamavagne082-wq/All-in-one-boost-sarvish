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
    <Link href={href} className="inline-flex items-center gap-2.5 text-white group shrink-0">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-600 to-cyan-500 shadow-lg shadow-blue-600/30 transition group-hover:scale-105">
        <svg
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="h-7 w-7"
        >
          <path
            d="M6 25L11.5 11H14.5L18.5 22L22.5 11H25.5L30 25H26.6L23.9 16.5L20 25H17L13.1 16.5L10.4 25H6Z"
            fill="white"
          />
          <path
            d="M24 7L29.5 6.5L28 12"
            stroke="#93C5FD"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="block text-base font-extrabold tracking-tight text-white">
            AM Boost Service
          </span>
          <span className="block text-[11px] font-medium text-blue-400">
            {bi('এএম বুস্ট সার্ভিস · Ad Agency', 'এএম বুস্ট সার্ভিস · অ্যাড এজেন্সি')}
          </span>
        </div>
      )}
    </Link>
  );
}
