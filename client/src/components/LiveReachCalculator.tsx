'use client';

import React, { useMemo, useState } from 'react';
import { Calculator, Eye, MessageCircle, TrendingUp, Users } from 'lucide-react';
import { usePreferences } from './AppPreferencesProvider';
import { CampaignObjective, Platform } from '@/lib/api';

interface LiveReachCalculatorProps {
  usdRate?: number;
}

const PLATFORMS: Platform[] = [
  'Facebook Boost',
  'YouTube Boost',
  'TikTok Boost',
  'FB Followers',
  'Group Promotion',
  'Combo Packages',
];

const SERVICES: CampaignObjective[] = [
  'Messages (Inbox/WhatsApp)',
  'Post Engagement',
  'Reach/Impressions',
  'Video Views',
  'Lead/Job Offer Promotion',
];

const PLATFORM_REACH_PER_USD: Record<Platform, number> = {
  'Facebook Boost': 1150,
  'YouTube Boost': 780,
  'TikTok Boost': 1600,
  'FB Followers': 240,
  'Group Promotion': 950,
  'Animation Video': 600,
  'Combo Packages': 1300,
};

const OBJECTIVE_MODIFIER: Record<
  CampaignObjective,
  { reachFactor: number; impressionMultiplier: number; resultRate: number; resultLabel: string }
> = {
  'Messages (Inbox/WhatsApp)': {
    reachFactor: 0.72,
    impressionMultiplier: 1.48,
    resultRate: 0.018,
    resultLabel: 'Est. Messages / Inquiries',
  },
  'Post Engagement': {
    reachFactor: 1.0,
    impressionMultiplier: 1.38,
    resultRate: 0.062,
    resultLabel: 'Est. Reactions / Shares',
  },
  'Reach/Impressions': {
    reachFactor: 1.35,
    impressionMultiplier: 1.62,
    resultRate: 0.024,
    resultLabel: 'Est. Link Clicks',
  },
  'Video Views': {
    reachFactor: 1.2,
    impressionMultiplier: 1.52,
    resultRate: 0.42,
    resultLabel: 'Est. Video Views (3s+)',
  },
  'Lead/Job Offer Promotion': {
    reachFactor: 0.85,
    impressionMultiplier: 1.44,
    resultRate: 0.025,
    resultLabel: 'Est. Leads / Job Applicants',
  },
  'Follower & Engagement Growth': {
    reachFactor: 0.9,
    impressionMultiplier: 1.3,
    resultRate: 0.08,
    resultLabel: 'Est. Followers / Reactions',
  },
  'Animation Video Production': {
    reachFactor: 1.15,
    impressionMultiplier: 1.5,
    resultRate: 0.35,
    resultLabel: 'Est. Reel Plays / Views',
  },
};

export function LiveReachCalculator({ usdRate = 130 }: LiveReachCalculatorProps) {
  const { bi } = usePreferences();
  const [platform, setPlatform] = useState<Platform>('Facebook Boost');
  const [serviceType, setServiceType] = useState<CampaignObjective>('Messages (Inbox/WhatsApp)');
  const [currency, setCurrency] = useState<'USD' | 'BDT'>('USD');
  const [budgetValue, setBudgetValue] = useState('20');
  const [durationDays, setDurationDays] = useState('5');

  const estimate = useMemo(() => {
    const raw = Math.max(1, Number(budgetValue) || 1);
    const days = Math.max(1, Math.min(365, Math.floor(Number(durationDays) || 1)));
    const budgetUSD = currency === 'USD' ? raw : raw / usdRate;

    const basePerUsd = PLATFORM_REACH_PER_USD[platform];
    const mod = OBJECTIVE_MODIFIER[serviceType];
    const pacingBonus = days >= 5 ? 1.08 : 1.0;

    const midReach = Math.round(budgetUSD * basePerUsd * mod.reachFactor * pacingBonus);
    const minReach = Math.round(midReach * 0.82);
    const maxReach = Math.round(midReach * 1.18);

    const minImpressions = Math.round(minReach * mod.impressionMultiplier);
    const maxImpressions = Math.round(maxReach * mod.impressionMultiplier);

    const minResults = Math.max(1, Math.round(minReach * mod.resultRate));
    const maxResults = Math.max(minResults + 1, Math.round(maxReach * mod.resultRate));

    return {
      budgetUSD,
      days,
      minReach,
      maxReach,
      dailyReach: Math.round(midReach / days),
      minImpressions,
      maxImpressions,
      minResults,
      maxResults,
      resultLabel: mod.resultLabel,
    };
  }, [platform, serviceType, currency, budgetValue, durationDays, usdRate]);

  return (
    <section className="rounded-2xl border border-indigo-500/35 bg-slate-900/80 p-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-white">
              {bi('Live Reach & Results Calculator', 'লাইভ রিচ ও ফলাফল ক্যালকুলেটর')}
            </h2>
            <p className="text-xs text-slate-400">
              {bi(
                'Preview estimated Reach, Impressions, and Messages/Results before launching.',
                'অর্ডার করার আগে আনুমানিক রিচ, ইম্প্রেশন এবং মেসেজ/ফলাফল দেখে নিন।'
              )}
            </p>
          </div>
        </div>

        <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setCurrency('USD')}
            className={`rounded-md px-2.5 py-1 font-semibold ${
              currency === 'USD' ? 'bg-blue-600 text-white' : 'text-slate-400'
            }`}
          >
            USD ($)
          </button>
          <button
            type="button"
            onClick={() => setCurrency('BDT')}
            className={`rounded-md px-2.5 py-1 font-semibold ${
              currency === 'BDT' ? 'bg-blue-600 text-white' : 'text-slate-400'
            }`}
          >
            BDT (৳)
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            {bi('Platform', 'প্ল্যাটফর্ম')}
          </label>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as Platform)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-blue-500"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            {bi('Service Objective', 'ক্যাম্পেইনের লক্ষ্য')}
          </label>
          <select
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value as CampaignObjective)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-blue-500"
          >
            {SERVICES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            {bi(`Budget (${currency})`, `বাজেট (${currency})`)}
          </label>
          <input
            type="number"
            min={1}
            value={budgetValue}
            onChange={(e) => setBudgetValue(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            {bi('Duration (Days)', 'সময়কাল (দিন)')}
          </label>
          <input
            type="number"
            min={1}
            max={365}
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Dynamic Output Cards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{bi('Estimated Reach', 'আনুমানিক রিচ')}</span>
            <Users className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-white">
            {estimate.minReach.toLocaleString()} – {estimate.maxReach.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            ~{estimate.dailyReach.toLocaleString()} {bi('people / day', 'জন / দিন')} ({estimate.days}{' '}
            {bi('days', 'দিন')})
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{bi('Estimated Impressions', 'আনুমানিক ইম্প্রেশন')}</span>
            <Eye className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-white">
            {estimate.minImpressions.toLocaleString()} – {estimate.maxImpressions.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {bi('Daily spend:', 'দৈনিক খরচ:')} ${(estimate.budgetUSD / estimate.days).toFixed(2)}/
            {bi('day', 'দিন')}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{estimate.resultLabel}</span>
            {serviceType.includes('Messages') ? (
              <MessageCircle className="h-4 w-4 text-emerald-400" />
            ) : (
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            )}
          </div>
          <p className="mt-2 text-xl font-extrabold text-emerald-400">
            {estimate.minResults.toLocaleString()} – {estimate.maxResults.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {bi(
              `Estimated performance based on ${platform} benchmarks`,
              `${platform} বেঞ্চমার্ক অনুযায়ী আনুমানিক ফলাফল`
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
