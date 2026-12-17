'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, Layers, Sparkles } from 'lucide-react';
import {
  AgencySettings,
  DEFAULT_SETTINGS,
  calculateDynamicBDT,
  fetchSettings,
  getStoredToken,
  getStoredUser,
} from '@/lib/api';
import { usePreferences } from './AppPreferencesProvider';

export function DynamicComboShowcase() {
  const router = useRouter();
  const { bi } = usePreferences();
  const [settings, setSettings] = useState<AgencySettings>(DEFAULT_SETTINGS);

  function handleComboSelect() {
    const dest = '/dashboard?service=combo';
    if (getStoredToken() && getStoredUser()) {
      router.push(dest);
    } else {
      router.push(`/signup?next=${encodeURIComponent(dest)}`);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetchSettings()
      .then((res) => {
        if (!cancelled && res.settings) {
          setSettings(res.settings);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const activeCombos = (settings.comboPackages || []).filter((c) => c.active !== false);

  return (
    <div className="mt-14 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            {bi(
              `Live Dynamic Exchange Rate (৳${settings.usdRate}/USD)`,
              `লাইভ ডায়নামিক ডলার রেট (৳${settings.usdRate}/USD)`
            )}
          </span>
          <h2 className="mt-1 text-2xl font-bold text-white">
            {bi('Combo Packages', 'কম্বো প্যাকেজসমূহ')}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {bi(
              'All BDT totals calculate dynamically from Admin USD rate, agency fee, and VAT.',
              'অ্যাডমিন নির্ধারিত ডলার রেট, এজেন্সি ফি এবং ভ্যাট অনুযায়ী স্বয়ংক্রিয়ভাবে টাকা (BDT) হিসাব করা হয়।'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleComboSelect}
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-400 hover:underline"
        >
          <span>{bi('Order a Combo Package', 'কম্বো প্যাকেজ অর্ডার করুন')}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {activeCombos.map((combo) => {
          const calc = calculateDynamicBDT(combo.baseUSD, settings, 0);
          return (
            <div
              key={combo.id}
              className="flex flex-col justify-between rounded-2xl border border-indigo-500/35 bg-gradient-to-b from-indigo-950/35 to-slate-900/80 p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                    <Layers className="h-4 w-4" />
                  </span>
                  <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-bold text-indigo-200">
                    ${combo.baseUSD} USD · {combo.durationDays}
                    {bi('d', ' দিন')}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-white">{combo.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {combo.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-3">
                <div>
                  <span className="text-[11px] text-slate-400">
                    {bi('Dynamic Total', 'সর্বমোট মূল্য')}
                  </span>
                  <p className="text-lg font-extrabold text-emerald-400">
                    ৳{calc.totalBDT.toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleComboSelect}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  {bi('Select', 'সিলেক্ট করুন')}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
