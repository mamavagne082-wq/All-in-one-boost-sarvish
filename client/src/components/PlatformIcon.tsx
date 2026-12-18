'use client';

import React from 'react';

export type BrandIconKind =
  | 'Facebook Boost'
  | 'YouTube Boost'
  | 'TikTok Boost'
  | 'FB Followers'
  | 'Group Promotion'
  | 'Animation Video'
  | 'Combo Packages'
  | 'facebook-boost'
  | 'youtube-boost'
  | 'tiktok-boost'
  | 'fb-followers'
  | 'group-promo'
  | 'animation-video'
  | 'combo';

export function PlatformIcon({
  platform,
  size = 20,
  className = '',
}: {
  platform: BrandIconKind | string;
  size?: number;
  className?: string;
}) {
  const normalized = platform.toLowerCase();

  if (
    normalized.includes('youtube') ||
    normalized === 'youtube-boost' ||
    normalized === 'youtube boost'
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#FF0000" />
        <path d="M10 8.8L16.2 12L10 15.2V8.8Z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (
    normalized.includes('tiktok') ||
    normalized === 'tiktok-boost' ||
    normalized === 'tiktok boost'
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <path
          d="M15.8 6.2c.6 1.2 1.7 2 3 2.2v2.4c-1.1 0-2.2-.4-3-1v4.4a4.2 4.2 0 1 1-3.6-4.1v2.4a1.8 1.8 0 1 0 1.2 1.7V5.5h2.4v.7Z"
          fill="#25F4EE"
          transform="translate(-0.5 -0.4)"
        />
        <path
          d="M15.8 6.2c.6 1.2 1.7 2 3 2.2v2.4c-1.1 0-2.2-.4-3-1v4.4a4.2 4.2 0 1 1-3.6-4.1v2.4a1.8 1.8 0 1 0 1.2 1.7V5.5h2.4v.7Z"
          fill="#FE2C55"
          transform="translate(0.5 0.4)"
        />
        <path
          d="M15.8 6.2c.6 1.2 1.7 2 3 2.2v2.4c-1.1 0-2.2-.4-3-1v4.4a4.2 4.2 0 1 1-3.6-4.1v2.4a1.8 1.8 0 1 0 1.2 1.7V5.5h2.4v.7Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (
    normalized.includes('animation') ||
    normalized === 'animation-video' ||
    normalized === 'animation video'
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#C026D3" />
        <path d="M5.5 8.5h13v9a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5v-9Z" fill="#FFFFFF" />
        <path d="M9.8 11.2 15 13.8l-5.2 2.6v-5.2Z" fill="#C026D3" />
        <path d="M6.5 5.5h11l-1.5 2H5l1.5-2Z" fill="#F5D0FE" />
      </svg>
    );
  }

  if (normalized.includes('combo') || normalized === 'combo') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6" fill="#4F46E5" />
        <path d="M12 5.5 18.5 9 12 12.5 5.5 9 12 5.5Z" fill="#FFFFFF" />
        <path
          d="M5.5 12.5 12 16l6.5-3.5M5.5 15.8 12 19.3l6.5-3.5"
          stroke="#C7D2FE"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (normalized.includes('group') || normalized === 'group-promo') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10.5" fill="#0866FF" />
        <circle cx="12" cy="9.3" r="2.2" fill="#FFFFFF" />
        <circle cx="7.4" cy="10.4" r="1.6" fill="#DBEAFE" />
        <circle cx="16.6" cy="10.4" r="1.6" fill="#DBEAFE" />
        <path
          d="M7.5 16.7c0-2.1 2-3.4 4.5-3.4s4.5 1.3 4.5 3.4"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Default: Official Facebook Blue Circle + f
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10.5" fill="#1877F2" />
      <path
        d="M13.5 19.8v-6.9h2.3l.35-2.7H13.5V8.5c0-.78.22-1.31 1.34-1.31h1.43V4.77c-.25-.03-1.1-.11-2.09-.11-2.07 0-3.48 1.26-3.48 3.58v1.96H8.35v2.7h2.35v6.9h2.8Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
