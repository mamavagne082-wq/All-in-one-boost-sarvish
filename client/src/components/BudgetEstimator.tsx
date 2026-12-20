'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Calculator, Eye, Sparkles, TrendingUp, Users } from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import {
  AgencySettings,
  DEFAULT_SETTINGS,
  getStoredToken,
  getStoredUser,
} from '@/lib/api';

const PRESET_BDT = [200, 500, 1000, 2500, 5000];

export function BudgetEstimator({ settings }: { settings: AgencySettings }) {
  const router = useRouter();
  const { bi, formatMoney } = usePreferences();
  const [budgetBDT, setBudgetBDT] = useState<number>(500);

  const estimates = useMemo(() => {
    const cleanBDT = Math.max(50, Math.min(200000, Number(budgetBDT) || 500));
    const catalog = settings.serviceCatalog?.length
      ? settings.serviceCatalog
      : DEFAULT_SETTINGS.serviceCatalog || [];

    const firstFollowerRate =
      catalog.find((c) => c.active !== false && c.platform === 'FB Followers' && c.engagementType === 'Followers')
        ?.priceBDT ||
      settings.packageRatesBDT?.fbFollowersPer1kBDT ||
      150;

    const firstReactRate =
      catalog.find((c) => c.active !== false && c.platform === 'FB Followers' && c.engagementType === 'Likes/Reactions')
        ?.priceBDT ||
      settings.packageRatesBDT?.fbLikesPer1kBDT ||
      90;

    const estFollowers = Math.round((cleanBDT / Math.max(1, firstFollowerRate)) * 1000);
    const estReactions = Math.round((cleanBDT / Math.max(1, firstReactRate)) * 1000);

    // For paid ad boosts, strip agency fee + VAT fraction to estimate usable USD ad spend
    const vatFactor = 1 + (settings.vatPercent || 0) / 100;
    const feeFactor =
      settings.agencyFeeType === 'flat' ? 1 : 1 + (settings.commissionFee || 0) / 100;
    const usableBDT =
      settings.agencyFeeType === 'flat'
        ? Math.max(0, cleanBDT / vatFactor - (settings.flatCommissionBDT || 0))
        : cleanBDT / (vatFactor * feeFactor);

    const estUSD = Math.max(0.5, usableBDT / (settings.usdRate || 130));
    const fbReachLow = Math.round(estUSD * 1600);
    const fbReachHigh = Math.round(estUSD * 3800);

    const ytPer1kUSD = settings.serviceBaseUSD?.ytBoostPer1kUSD || 6;
    const tiktokPer1kUSD = settings.serviceBaseUSD?.tiktokBoostPer1kUSD || 4;
    const estYtViews = Math.round((estUSD / Math.max(0.5, ytPer1kUSD)) * 1000);
    const estTiktokViews = Math.round((estUSD / Math.max(0.5, tiktokPer1kUSD)) * 1000);

    return {
      cleanBDT,
      estUSD,
      estFollowers,
      estReactions,
      fbReachLow,
      fbReachHigh,
      estYtViews,
      estTiktokViews,
      firstFollowerRate,
    };
  }, [budgetBDT, settings]);

  function startOrder(slug: string) {
    const target = `/dashboard?service=${encodeURIComponent(slug)}`;
    const hasSession = Boolean(getStoredToken() && getStoredUser());
    router.push(hasSession ? target : `/signup?next=${encodeURIComponent(target)}`);
  }

  return (
    <section className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-slate-900/95 via-slate-950 to-indigo-950/35 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
            <Calculator className="h-3.5 w-3.5" />
            {bi('Live Budget Estimator', 'লাইভ বাজেট এস্টিমেটর')}
          </span>
          <h2 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">
            {bi(
              'See What Your Budget Can Deliver Before Ordering',
              'বাজেট বসিয়ে দেখুন কত ফলোয়ার, রিচ বা ভিউ পাবেন'
            )}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {bi(
              'Slide or enter any amount in BDT to estimate Followers, FB Ad Reach, YouTube & TikTok Views instantly.',
              'স্লাইডার টেনে বা টাকার পরিমাণ লিখে তাৎক্ষণিক আনুমানিক ফলোয়ার, ফেসবুক রিচ, ইউটিউব ও টিকটক ভিউ দেখুন।'
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-right">
          <span className="block text-[11px] text-slate-400">
            {bi('Selected Budget', 'নির্বাচিত বাজেট')}
          </span>
          <span className="text-2xl font-extrabold text-emerald-400">
            {formatMoney(estimates.cleanBDT, settings.usdRate)}
          </span>
          <span className="block text-[10px] text-slate-400">
            ≈ ${estimates.estUSD.toFixed(2)} {bi('Net Ad Spend', 'নেট অ্যাড স্পেন্ড')}
          </span>
        </div>
      </div>

      {/* Slider + Numeric Input + Quick Presets */}
      <div className="mt-5 grid gap-4 rounded-xl border border-slate-800 bg-slate-950/75 p-4 md:grid-cols-[1fr_auto]">
        <div className="space-y-3">
          <input
            type="range"
            min={100}
            max={20000}
            step={50}
            value={Math.min(20000, Math.max(100, estimates.cleanBDT))}
            onChange={(e) => setBudgetBDT(Number(e.target.value))}
            aria-label={bi('Budget slider in BDT', 'বাজেট স্লাইডার')}
            className="h-2 w-full cursor-pointer accent-blue-500"
          />
          <div className="flex flex-wrap gap-2">
            {PRESET_BDT.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setBudgetBDT(preset)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  estimates.cleanBDT === preset
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-blue-500/60'
                }`}
              >
                {formatMoney(preset, settings.usdRate)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="budget-est-input" className="text-xs font-semibold text-slate-400">
            BDT (৳):
          </label>
          <input
            id="budget-est-input"
            type="number"
            min={50}
            max={200000}
            value={budgetBDT}
            onChange={(e) => setBudgetBDT(Math.max(50, Number(e.target.value) || 50))}
            className="w-28 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-right text-sm font-bold text-white outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Output Comparison Cards */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
              <Users className="h-3.5 w-3.5" />
              {bi('FB Page Followers', 'FB পেজ ফলোয়ার')}
            </span>
            <p className="mt-2 text-2xl font-extrabold text-white">
              ~{estimates.estFollowers.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              @ {formatMoney(estimates.firstFollowerRate, settings.usdRate)} / 1K
            </p>
          </div>
          <button
            type="button"
            onClick={() => startOrder('fb-followers')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:underline"
          >
            <span>{bi('Order Followers', 'ফলোয়ার অর্ডার')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300">
              <TrendingUp className="h-3.5 w-3.5" />
              {bi('Facebook Ad Reach', 'ফেসবুক অ্যাড রিচ')}
            </span>
            <p className="mt-2 text-xl font-extrabold text-white">
              {estimates.fbReachLow.toLocaleString()} – {estimates.fbReachHigh.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {bi('Estimated targeted reach', 'আনুমানিক টার্গেটেড রিচ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => startOrder('facebook-boost')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-300 hover:underline"
          >
            <span>{bi('Boost Post Now', 'পোস্ট বুস্ট করুন')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
              <Eye className="h-3.5 w-3.5" />
              {bi('YouTube Discovery Views', 'ইউটিউব ভিডিও ভিউজ')}
            </span>
            <p className="mt-2 text-2xl font-extrabold text-white">
              ~{estimates.estYtViews.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {bi('Targeted YouTube video reach', 'টার্গেটেড ইউটিউব ভিউজ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => startOrder('youtube-boost')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:underline"
          >
            <span>{bi('Boost YouTube', 'ইউটিউব বুস্ট')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              {bi('TikTok Views / FB Reacts', 'টিকটক ভিউ / FB রিয়েক্ট')}
            </span>
            <p className="mt-2 text-2xl font-extrabold text-white">
              ~{estimates.estTiktokViews.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {bi('or ~', 'অথবা ~')}
              {estimates.estReactions.toLocaleString()} {bi('FB Reacts', 'FB রিয়েক্ট')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => startOrder('tiktok-boost')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:underline"
          >
            <span>{bi('Boost TikTok', 'টিকটক বুস্ট')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}

