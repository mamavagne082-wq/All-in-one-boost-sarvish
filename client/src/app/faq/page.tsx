'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, ChevronDown, HelpCircle } from 'lucide-react';
import { DEFAULT_SETTINGS, fetchSettings } from '@/lib/api';
import { PageAccessVisualGuide } from '@/components/PageAccessVisualGuide';

const FAQS = [
  {
    q: 'Why do I need to grant Page Advertiser access instead of sharing my password?',
    a: 'Meta recommends delegating Advertiser/Task Access inside New Pages Experience so your account stays secure. You retain full Page ownership while AM Boost Service launches and optimizes your boosted posts.',
  },
  {
    q: 'How long does payment verification take after submitting bKash, Nagad, Rocket, or Binance TrxID?',
    a: 'Most TrxID verifications are approved within 5–20 minutes during agency hours. Once verified, you receive an official Paid PDF invoice inside your Ads Manager dashboard and a Telegram alert notifies our media buyer immediately.',
  },
  {
    q: 'Can I target specific job seekers, cities, age groups, and countries?',
    a: 'Yes. Inside the Ads Manager campaign builder, you can choose multi-country targets, specific cities/areas, min/max age (13–65+), gender, campaign objective (Messages, Leads/Job Offers, Video Views, Engagement), and niche audience keywords.',
  },
  {
    q: 'How do Promo Codes work at checkout?',
    a: 'Enter an active AM Boost Service promo code in the checkout section and click Apply. The system checks expiration and applies the percentage discount directly to your final BDT payable amount.',
  },
  {
    q: 'Who is responsible for boosted job offers or promotional post content?',
    a: 'As stated in our mandatory Agency Notice, AM Boost Service acts strictly as a paid media-buying and promotion agency. Clients remain 100% responsible for their ad content, claims, and compliance with platform policies.',
  },
];

export default function FaqPage() {
  const [agencyFbLink, setAgencyFbLink] = useState(DEFAULT_SETTINGS.agencyFbLink);
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    let cancelled = false;
    fetchSettings()
      .then((res) => {
        if (!cancelled && res.settings?.agencyFbLink) {
          setAgencyFbLink(res.settings.agencyFbLink);
        }
      })
      .catch(() => {
        // Keep default fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
            <BookOpen className="h-3.5 w-3.5" />
            AM Boost Service Help Center
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
            Step-by-Step Page Access Tutorial &amp; FAQs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Visual walkthrough for granting Facebook Page Advertiser Access plus answers on TrxID
            verification, promo codes, PDF invoices, and campaign targeting.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <span>Open Ads Manager</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Embedded Step-by-Step Picture/Visual Guide */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">
          Visual Guide: Granting Facebook Page Advertiser Access
        </h2>
        <PageAccessVisualGuide agencyFbLink={agencyFbLink} />
      </section>

      {/* Accordion FAQs */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-blue-400" />
          <h2 className="text-xl font-bold text-white">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="text-sm font-bold text-white">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-blue-400' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-800 px-5 py-4 text-sm leading-relaxed text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
