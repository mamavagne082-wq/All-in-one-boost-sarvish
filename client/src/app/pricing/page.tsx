'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { BudgetEstimator } from '@/components/BudgetEstimator';
import { DisclaimerBanner } from '@/components/LegalDisclaimer';
import { PlatformIcon } from '@/components/PlatformIcon';
import {
  AgencySettings,
  CatalogPricingUnit,
  CatalogServiceCategory,
  DEFAULT_SETTINGS,
  ServiceCatalogItem,
  calculateDynamicBDT,
  fetchSettings,
  getStoredToken,
  getStoredUser,
} from '@/lib/api';

const PLATFORM_TABS: Array<{
  key: 'All' | CatalogServiceCategory;
  en: string;
  bn: string;
}> = [
  { key: 'All', en: 'All Services', bn: 'সব সার্ভিস' },
  { key: 'Facebook Boost', en: 'Facebook Boost', bn: 'ফেসবুক বুস্ট' },
  { key: 'FB Followers', en: 'FB Followers & Reacts', bn: 'FB ফলোয়ার ও রিয়েক্ট' },
  { key: 'YouTube Boost', en: 'YouTube Boost', bn: 'ইউটিউব বুস্ট' },
  { key: 'TikTok Boost', en: 'TikTok Boost', bn: 'টিকটক বুস্ট' },
  { key: 'Group Promotion', en: 'Group Promotion', bn: 'গ্রুপ প্রমোশন' },
  { key: 'Animation Video', en: 'Animation Video', bn: 'অ্যানিমেশন ভিডিও' },
];

type QualityFilter = 'ALL' | 'BD' | 'NON_DROP' | 'DROP' | 'HIDDEN' | 'BOT' | 'COMMENT';

const QUALITY_PILLS: Array<{ key: QualityFilter; en: string; bn: string }> = [
  { key: 'ALL', en: 'All Tiers', bn: 'সব কোয়ালিটি' },
  { key: 'BD', en: 'BD / Bangladesh', bn: 'BD / বাংলাদেশি' },
  { key: 'NON_DROP', en: 'Non-Drop', bn: 'নন-ড্রপ' },
  { key: 'DROP', en: 'Drop', bn: 'ড্রপ' },
  { key: 'HIDDEN', en: 'Hidden / Fast', bn: 'হিডেন / ফাস্ট' },
  { key: 'BOT', en: 'Bot / Cheap', bn: 'বট / চিপ' },
  { key: 'COMMENT', en: 'Comments & Reviews', bn: 'কমেন্ট ও রিভিউ' },
];

const SLUG_BY_PLATFORM: Record<CatalogServiceCategory, string> = {
  'Facebook Boost': 'facebook-boost',
  'YouTube Boost': 'youtube-boost',
  'TikTok Boost': 'tiktok-boost',
  'FB Followers': 'fb-followers',
  'Group Promotion': 'group-promo',
  'Animation Video': 'animation-video',
};

function matchesQuality(item: ServiceCatalogItem, filter: QualityFilter): boolean {
  if (filter === 'ALL') return true;
  const text = `${item.title} ${item.badge} ${item.description}`.toLowerCase();
  if (filter === 'BD') return /\bbd\b|bangladesh/.test(text);
  if (filter === 'NON_DROP') return /non[-\s]?drop/.test(text);
  if (filter === 'DROP') return /\bdrop\b/.test(text) && !/non[-\s]?drop/.test(text);
  if (filter === 'HIDDEN') return /hidden|ultra fast/.test(text);
  if (filter === 'BOT') return /\bbot\b|cheap/.test(text);
  if (filter === 'COMMENT') return /comment|review/.test(text);
  return true;
}

function formatUnitLabel(unit: CatalogPricingUnit, isBn: boolean): string {
  switch (unit) {
    case 'per_1k':
      return isBn ? 'প্রতি ১,০০০ (1K)' : 'per 1,000 (1K)';
    case 'per_post':
      return isBn ? 'প্রতি পোস্ট / শেয়ার' : 'per Post / Share';
    case 'per_min':
      return isBn ? 'প্রতি মিনিট' : 'per Minute';
    case 'per_usd':
      return isBn ? 'প্রতি $১ USD বাজেট' : 'per $1 USD Budget';
    case 'fixed_bdt':
    default:
      return isBn ? 'নির্ধারিত প্যাকেজ' : 'Fixed Package';
  }
}

export default function PricingRateChartPage() {
  const router = useRouter();
  const { bi, lang, formatMoney } = usePreferences();
  const isBn = lang === 'bn';

  const [settings, setSettings] = useState<AgencySettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [platformTab, setPlatformTab] = useState<'All' | CatalogServiceCategory>('All');
  const [qualityFilter, setQualityFilter] = useState<QualityFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sampleUSD, setSampleUSD] = useState<number>(5);

  const loadRates = () => {
    setLoading(true);
    fetchSettings()
      .then((res) => {
        if (res.settings) setSettings(res.settings);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = window.setTimeout(loadRates, 0);
    return () => window.clearTimeout(t);
  }, []);

  const catalogItems = useMemo(() => {
    const raw =
      settings.serviceCatalog && settings.serviceCatalog.length > 0
        ? settings.serviceCatalog
        : DEFAULT_SETTINGS.serviceCatalog || [];
    return raw.filter((item) => item.active !== false);
  }, [settings.serviceCatalog]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogItems.filter((item) => {
      if (platformTab !== 'All' && item.platform !== platformTab) return false;
      if (!matchesQuality(item, qualityFilter)) return false;
      if (!q) return true;
      const hay = `${item.platform} ${item.title} ${item.badge} ${item.description}`.toLowerCase();
      return hay.includes(q);
    });
  }, [catalogItems, platformTab, qualityFilter, searchQuery]);

  const activeCombos = useMemo(
    () => (settings.comboPackages || []).filter((c) => c.active !== false),
    [settings.comboPackages]
  );

  const samplePricing = useMemo(
    () => calculateDynamicBDT(Math.max(1, sampleUSD || 1), settings),
    [sampleUSD, settings]
  );

  function goToOrder(slug: string, catalogItemId?: string) {
    const params = new URLSearchParams({ service: slug });
    if (catalogItemId) params.set('item', catalogItemId);
    const target = `/dashboard?${params.toString()}`;
    const hasSession = Boolean(getStoredToken() && getStoredUser());
    if (hasSession) {
      router.push(target);
    } else {
      router.push(`/signup?next=${encodeURIComponent(target)}`);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <DisclaimerBanner className="mb-6" />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
            <Tag className="h-3.5 w-3.5" />
            {bi('Transparent Live Rate Chart', 'সকল সার্ভিসের লাইভ রেট চার্ট')}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {bi('Service Price List & Boost Rates', 'সার্ভিস প্রাইস লিস্ট ও বুস্ট রেট')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {bi(
              'Browse every active rate in BDT updated live from our agency control panel—no login required.',
              'লগইন ছাড়াই আমাদের সকল অ্যাক্টিভ ফেসবুক বুস্ট, ফলোয়ার, রিয়েক্ট, ইউটিউব, টিকটক ও গ্রুপ প্রমোশনের আপডেটেড রেট দেখুন।'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadRates}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-blue-500"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            <span>{bi('Refresh Rates', 'রেট রিফ্রেশ')}</span>
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
          >
            <span>{bi('Open Ads Manager', 'অ্যাডস ম্যানেজার খুলুন')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Live USD Rate & Quick Calculator Strip */}
      <div className="mt-6 grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
            <Calculator className="h-4 w-4" />
            <span>{bi('Live Dollar & Agency Billing Formula', 'লাইভ ডলার রেট ও বিলিং ফর্মুলা')}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 font-bold text-blue-200">
              $1 USD = ৳{settings.usdRate} BDT
            </span>
            <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-300">
              {bi('Agency Fee', 'এজেন্সি ফি')}:{' '}
              <strong className="text-white">
                {settings.agencyFeeType === 'flat'
                  ? `৳${settings.flatCommissionBDT}`
                  : `${settings.commissionFee}%`}
              </strong>
            </span>
            <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-300">
              VAT: <strong className="text-white">{settings.vatPercent}%</strong>
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">
            {bi(
              'Ad Boost USD budgets automatically convert using the live USD rate plus agency fee and VAT above.',
              'অ্যাড বুস্টের USD বাজেট উপরের লাইভ ডলার রেট, এজেন্সি ফি ও ভ্যাট অনুযায়ী স্বয়ংক্রিয়ভাবে টাকায় হিসাব হয়।'
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="quick-usd-estimate"
              className="text-xs font-semibold text-slate-300"
            >
              {bi('Quick Ad Budget Estimator ($ USD)', 'দ্রুত অ্যাড বাজেট ক্যালকুলেটর ($ USD)')}
            </label>
            <input
              id="quick-usd-estimate"
              type="number"
              min={1}
              max={5000}
              value={sampleUSD}
              onChange={(e) => setSampleUSD(Math.max(1, Number(e.target.value) || 1))}
              className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-right text-sm font-bold text-white outline-none focus:border-blue-500"
            />
          </div>
          <div className="mt-3 flex items-baseline justify-between border-t border-slate-800 pt-2.5">
            <span className="text-xs text-slate-400">
              Base {formatMoney(samplePricing.baseBDT, settings.usdRate)} + Fee{' '}
              {formatMoney(samplePricing.feeBDT, settings.usdRate)} + VAT{' '}
              {formatMoney(samplePricing.vatBDT, settings.usdRate)}
            </span>
            <span className="text-xl font-extrabold text-emerald-400">
              {formatMoney(samplePricing.totalBDT, settings.usdRate)}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Live Budget Estimator */}
      <div className="mt-6">
        <BudgetEstimator settings={settings} />
      </div>

      {/* Filters & Search */}
      <div className="mt-7 space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={bi(
                'Search rate chart (e.g., BD, Non Drop, Hidden, React, Comment, 1K)...',
                'সার্ভিস বা রেট খুঁজুন (যেমন: BD, Non Drop, Hidden, React, Comment)...'
              )}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
            />
          </div>
          <div className="text-xs font-medium text-slate-400">
            {bi(
              `Showing ${filteredCatalog.length} of ${catalogItems.length} active rates`,
              `মোট ${catalogItems.length}টির মধ্যে ${filteredCatalog.length}টি রেট দেখাচ্ছে`
            )}
          </div>
        </div>

        {/* Platform Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {PLATFORM_TABS.map((tab) => {
            const active = platformTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPlatformTab(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-blue-500/60'
                }`}
              >
                {tab.key !== 'All' && <PlatformIcon platform={tab.key} size={14} />}
                <span>{bi(tab.en, tab.bn)}</span>
              </button>
            );
          })}
        </div>

        {/* Quality Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {bi('Filter Tier:', 'ক্যাটাগরি:')}
          </span>
          {QUALITY_PILLS.map((pill) => {
            const active = qualityFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setQualityFilter(pill.key)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {bi(pill.en, pill.bn)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Catalog Grid */}
      {filteredCatalog.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
          <p className="text-sm font-medium text-slate-300">
            {bi('No services match your current search or filter.', 'আপনার খোঁজা ফিল্টার অনুযায়ী কোনো সার্ভিস পাওয়া যায়নি।')}
          </p>
          <button
            type="button"
            onClick={() => {
              setPlatformTab('All');
              setQualityFilter('ALL');
              setSearchQuery('');
            }}
            className="mt-3 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-blue-300 hover:bg-slate-700"
          >
            {bi('Reset All Filters', 'ফিল্টার রিসেট করুন')}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCatalog.map((item) => {
            const slug = SLUG_BY_PLATFORM[item.platform] || 'facebook-boost';
            const isBD = /\bbd\b/i.test(`${item.title} ${item.badge}`);
            const isNonDrop = /non[-\s]?drop/i.test(`${item.title} ${item.badge}`);
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-blue-500/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <PlatformIcon platform={item.platform} size={18} />
                      <span>{item.platform}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {isBD && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                          BD
                        </span>
                      )}
                      {isNonDrop && (
                        <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-300">
                          Non-Drop
                        </span>
                      )}
                      {item.badge && (
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </div>

                  <h2 className="mt-3 text-base font-bold leading-snug text-white">
                    {item.title}
                  </h2>

                  {item.engagementType && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-sky-300">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{item.engagementType}</span>
                    </p>
                  )}

                  {item.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-end justify-between border-t border-slate-800 pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-slate-500">
                      {formatUnitLabel(item.unit, isBn)}
                    </p>
                    <p className="text-2xl font-extrabold text-emerald-400">
                      {formatMoney(Number(item.priceBDT || 0), settings.usdRate)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => goToOrder(slug, item.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
                  >
                    <span>{bi('Order Now', 'অর্ডার করুন')}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Active Combo Packages */}
      {activeCombos.length > 0 && (
        <div className="mt-12">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-purple-400">
                <Sparkles className="h-3.5 w-3.5" />
                {bi('Bundled Growth Deals', 'স্পেশাল কম্বো প্যাকেজ')}
              </span>
              <h2 className="mt-1 text-2xl font-bold text-white">
                {bi('All-in-One Combo Packages', 'অল-ইন-ওয়ান কম্বো প্যাকেজসমূহ')}
              </h2>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeCombos.map((combo) => {
              const bdt = calculateDynamicBDT(combo.baseUSD, settings).totalBDT;
              return (
                <div
                  key={combo.id}
                  className="flex flex-col justify-between rounded-2xl border border-purple-500/30 bg-gradient-to-br from-slate-900 to-slate-950 p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-300">
                        <Package className="h-3.5 w-3.5" />
                        {combo.durationDays} {bi('Days', 'দিন')}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">
                        ${combo.baseUSD} USD
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-white">{combo.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {combo.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                    <div>
                      <p className="text-[11px] text-slate-500">
                        {bi('Live Total (Incl. Fee & VAT)', 'মোট মূল্য (ফি ও ভ্যাটসহ)')}
                      </p>
                      <p className="text-xl font-extrabold text-emerald-400">
                        {formatMoney(bdt, settings.usdRate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToOrder('combo')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-purple-500"
                    >
                      <span>{bi('Order Combo', 'কম্বো অর্ডার')}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
