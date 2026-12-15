'use client';

import { useState } from 'react';
import { Check, Copy, Globe, ShieldAlert, UserCheck } from 'lucide-react';

interface PageAccessVisualGuideProps {
  agencyFbLink?: string;
}

const VISUAL_STEPS = [
  {
    step: 'Step 1',
    title: 'Switch to Your Facebook Page & Open Settings',
    caption:
      'Click your profile photo in the top-right corner of Facebook, switch into the Page you want to boost, then click Settings & Privacy → Settings.',
    mockup: (
      <svg viewBox="0 0 320 150" className="w-full rounded-xl border border-slate-800 bg-slate-950">
        <rect x="0" y="0" width="320" height="28" fill="#0F172A" />
        <circle cx="295" cy="14" r="8" fill="#2563EB" />
        <text x="14" y="18" fill="#93C5FD" fontSize="10" fontWeight="bold">
          Facebook Page Switcher
        </text>
        <rect x="170" y="34" width="136" height="104" rx="8" fill="#1E293B" stroke="#334155" />
        <rect x="180" y="46" width="116" height="22" rx="5" fill="#2563EB" fillOpacity="0.2" />
        <text x="188" y="60" fill="#60A5FA" fontSize="9" fontWeight="bold">
          ✓ Switched to Your Page
        </text>
        <text x="188" y="84" fill="#E2E8F0" fontSize="9">
          ⚙ Settings &amp; Privacy
        </text>
        <text x="196" y="102" fill="#38BDF8" fontSize="9" fontWeight="bold">
          → Settings
        </text>
      </svg>
    ),
  },
  {
    step: 'Step 2',
    title: 'Open "New Pages Experience" → "Page Access"',
    caption:
      'In the left sidebar of Page Settings, select "New Pages Experience" (or Page Setup) and open the "Page Access" panel.',
    mockup: (
      <svg viewBox="0 0 320 150" className="w-full rounded-xl border border-slate-800 bg-slate-950">
        <rect x="12" y="12" width="105" height="126" rx="6" fill="#0F172A" stroke="#1E293B" />
        <text x="20" y="32" fill="#94A3B8" fontSize="8.5">
          General
        </text>
        <rect x="16" y="42" width="97" height="20" rx="4" fill="#2563EB" />
        <text x="22" y="55" fill="#FFFFFF" fontSize="8.5" fontWeight="bold">
          New Pages Experience
        </text>
        <text x="20" y="78" fill="#38BDF8" fontSize="8.5" fontWeight="bold">
          • Page Access
        </text>
        <rect x="128" y="12" width="180" height="126" rx="6" fill="#1E293B" />
        <text x="140" y="34" fill="#FFFFFF" fontSize="10" fontWeight="bold">
          Page Access
        </text>
        <text x="140" y="54" fill="#CBD5E1" fontSize="8.5">
          People with Facebook access
        </text>
        <rect x="242" y="42" width="54" height="18" rx="4" fill="#2563EB" />
        <text x="250" y="54" fill="#FFFFFF" fontSize="8.5" fontWeight="bold">
          Add New
        </text>
        <text x="140" y="92" fill="#CBD5E1" fontSize="8.5">
          People with task access (Ads)
        </text>
        <rect x="242" y="80" width="54" height="18" rx="4" fill="#0EA5E9" />
        <text x="250" y="92" fill="#FFFFFF" fontSize="8.5" fontWeight="bold">
          Add New
        </text>
      </svg>
    ),
  },
  {
    step: 'Step 3',
    title: 'Paste the AM Boost Service Profile Link',
    caption:
      'Click "Add New", paste our copied AM Boost Service Facebook Profile link in the search box, and select our official agency profile.',
    mockup: (
      <svg viewBox="0 0 320 150" className="w-full rounded-xl border border-slate-800 bg-slate-950">
        <rect x="24" y="14" width="272" height="122" rx="8" fill="#1E293B" stroke="#334155" />
        <text x="38" y="34" fill="#FFFFFF" fontSize="10" fontWeight="bold">
          Who should have access to this Page?
        </text>
        <rect x="38" y="44" width="244" height="24" rx="5" fill="#0F172A" stroke="#3B82F6" />
        <text x="46" y="59" fill="#93C5FD" fontSize="8.5">
          facebook.com/am-boost-service
        </text>
        <rect x="38" y="76" width="244" height="44" rx="6" fill="#0F172A" />
        <circle cx="58" cy="98" r="11" fill="#4F46E5" />
        <text x="51" y="101" fill="#FFFFFF" fontSize="8" fontWeight="bold">
          AM
        </text>
        <text x="76" y="95" fill="#FFFFFF" fontSize="9.5" fontWeight="bold">
          AM Boost Service Official
        </text>
        <text x="76" y="109" fill="#34D399" fontSize="8">
          Verified Agency Partner Profile
        </text>
      </svg>
    ),
  },
  {
    step: 'Step 4',
    title: 'Enable "Ads" & "Insights" (Advertiser Access)',
    caption:
      'Toggle ON Ads and Insights (or Full Control if requested), click Give Access, and enter your Facebook password once to confirm.',
    mockup: (
      <svg viewBox="0 0 320 150" className="w-full rounded-xl border border-slate-800 bg-slate-950">
        <rect x="24" y="14" width="272" height="122" rx="8" fill="#1E293B" stroke="#334155" />
        <text x="38" y="34" fill="#FFFFFF" fontSize="10" fontWeight="bold">
          Permissions for AM Boost Service
        </text>
        <text x="38" y="56" fill="#E2E8F0" fontSize="9">
          Ads (Create, manage &amp; boost ads)
        </text>
        <rect x="248" y="45" width="30" height="14" rx="7" fill="#10B981" />
        <circle cx="270" cy="52" r="5" fill="#FFFFFF" />
        <text x="38" y="78" fill="#E2E8F0" fontSize="9">
          Insights (Track reach &amp; metrics)
        </text>
        <rect x="248" y="67" width="30" height="14" rx="7" fill="#10B981" />
        <circle cx="270" cy="74" r="5" fill="#FFFFFF" />
        <rect x="190" y="98" width="90" height="24" rx="6" fill="#2563EB" />
        <text x="208" y="113" fill="#FFFFFF" fontSize="9" fontWeight="bold">
          Give Access
        </text>
      </svg>
    ),
  },
];

export function PageAccessVisualGuide({
  agencyFbLink = 'https://facebook.com/am-boost-service',
}: PageAccessVisualGuideProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(agencyFbLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-500/35 bg-slate-900/80 p-5">
        <div className="flex items-start gap-3">
          <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" />
          <div>
            <h3 className="text-base font-bold text-white">
              Agency Profile Link for Facebook Page Advertiser Access
            </h3>
            <p className="text-xs text-slate-400">
              Copy this official AM Boost Service link and invite it under Page Settings → Page
              Access.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2">
          <Globe className="h-4 w-4 text-blue-400" />
          <code className="text-xs font-semibold text-blue-200">{agencyFbLink}</code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-500"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {VISUAL_STEPS.map((item) => (
          <div
            key={item.step}
            className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5"
          >
            <div>
              <span className="inline-block rounded-full bg-blue-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-blue-300">
                {item.step}
              </span>
              <h4 className="mt-2 text-base font-bold text-white">{item.title}</h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.caption}</p>
            </div>
            <div className="mt-4">{item.mockup}</div>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          <strong>Never share your Facebook password:</strong> AM Boost Service only needs
          Advertiser/Task access on your Page. You keep 100% ownership and can revoke access at any
          time once your campaign completes.
        </p>
      </div>
    </div>
  );
}
