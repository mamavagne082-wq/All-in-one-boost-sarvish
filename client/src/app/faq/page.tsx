'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, ChevronDown, HelpCircle } from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { DEFAULT_SETTINGS, fetchSettings } from '@/lib/api';
import { PageAccessVisualGuide } from '@/components/PageAccessVisualGuide';

const FAQS = [
  {
    qEn: 'Why do I need to grant Page Advertiser access instead of sharing my password?',
    qBn: 'কেন পাসওয়ার্ড না দিয়ে পেজে Advertiser এক্সেস দিতে হয়?',
    aEn: 'Meta recommends delegating Advertiser/Task Access inside New Pages Experience so your account stays secure. You retain full Page ownership while AM Boost Service launches and optimizes your boosted posts.',
    aBn: 'Meta-র নিয়ম অনুযায়ী New Pages Experience-এ Advertiser/Task Access দিলে আপনার আইডি নিরাপদ থাকে। পেজের সম্পূর্ণ মালিকানা আপনার কাছেই থাকে, আর AM Boost Service আপনার পোস্ট বুস্ট ও অপটিমাইজ করে দেয়।',
  },
  {
    qEn: 'How long does payment verification take after submitting bKash, Nagad, Rocket, or Binance TrxID?',
    qBn: 'বিকাশ, নগদ, রকেট বা বাইন্যান্স TrxID দেওয়ার পর ভেরিফিকেশনে কত সময় লাগে?',
    aEn: 'Most TrxID verifications are approved within 5–20 minutes during agency hours. Once verified, you receive an official Paid PDF invoice inside your Ads Manager dashboard and a Telegram alert notifies our media buyer immediately.',
    aBn: 'অফিস টাইমে সাধারণত ৫–২০ মিনিটের মধ্যেই TrxID ভেরিফিকেশন সম্পন্ন হয়। ভেরিফাই হওয়ার সাথে সাথেই ড্যাশবোর্ডে অফিশিয়াল Paid PDF ইনভয়েস পাওয়া যায়।',
  },
  {
    qEn: 'Can I target specific job seekers, cities, age groups, and countries?',
    qBn: 'নির্দিষ্ট চাকরির প্রার্থী, শহর, বয়স ও দেশ অনুযায়ী টার্গেট করা যাবে কি?',
    aEn: 'Yes. Inside the Ads Manager campaign builder, you can choose multi-country targets, specific cities/areas, min/max age (13–65+), gender, campaign objective (Messages, Leads/Job Offers, Video Views, Engagement), and niche audience keywords.',
    aBn: 'হ্যাঁ, Ads Manager ফর্ম থেকে একাধিক দেশ, নির্দিষ্ট শহর/এলাকা, বয়স সীমা (১৩–৬৫+), জেন্ডার, ক্যাম্পেইন লক্ষ্য (মেসেজ, লিড/জব অফার, ভিডিও ভিউ, এনগেজমেন্ট) এবং নিশ কিওয়ার্ড বেছে নেওয়া যায়।',
  },
  {
    qEn: 'How do Promo Codes work at checkout?',
    qBn: 'চেকআউটে প্রোমো কোড কীভাবে কাজ করে?',
    aEn: 'Enter an active AM Boost Service promo code in the checkout section and click Apply. The system checks expiration and applies the percentage discount directly to your final BDT payable amount.',
    aBn: 'অর্ডার ফর্মে সক্রিয় AM Boost Service প্রোমো কোড লিখে Apply চাপলে মেয়াদ যাচাই করে স্বয়ংক্রিয়ভাবে মোট টাকার উপর ছাড় হিসাব হয়।',
  },
  {
    qEn: 'Who is responsible for boosted job offers or promotional post content?',
    qBn: 'বুস্ট করা চাকরির বিজ্ঞপ্তি বা যেকোনো পোস্টের কনটেন্টের দায় কার?',
    aEn: 'As stated in our mandatory Agency Notice, AM Boost Service acts strictly as a paid media-buying and promotion agency. Clients remain 100% responsible for their ad content, claims, and compliance with platform policies.',
    aBn: 'আমাদের বাধ্যতামূলক বিজ্ঞপ্তি অনুযায়ী, AM Boost Service কেবল একটি পেইড প্রমোশন এজেন্সি। পোস্টের বিষয়বস্তু, দাবি ও প্ল্যাটফর্ম নীতিমালার শতভাগ দায় ক্লায়েন্টের।',
  },
];

export default function FaqPage() {
  const { bi } = usePreferences();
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
            {bi('AM Boost Service Help Center', 'AM Boost Service সহায়তা কেন্দ্র')}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
            {bi(
              'Step-by-Step Page Access Tutorial & FAQs',
              'ধাপে ধাপে পেজ এক্সেস টিউটোরিয়াল ও সাধারণ প্রশ্নোত্তর'
            )}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {bi(
              'Visual walkthrough for granting Facebook Page Advertiser Access plus answers on TrxID verification, promo codes, PDF invoices, and campaign targeting.',
              'ফেসবুক পেজে Advertiser এক্সেস দেওয়ার ভিজ্যুয়াল গাইড এবং TrxID ভেরিফিকেশন, প্রোমো কোড ও টার্গেটিং সংক্রান্ত প্রশ্নোত্তর।'
            )}
          </p>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <span>{bi('Open Ads Manager', 'অ্যাডস ম্যানেজার খুলুন')}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Embedded Step-by-Step Picture/Visual Guide */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">
          {bi(
            'Visual Guide: Granting Facebook Page Advertiser Access',
            'ভিজ্যুয়াল গাইড: ফেসবুক পেজে Advertiser এক্সেস দেওয়ার নিয়ম'
          )}
        </h2>
        <PageAccessVisualGuide agencyFbLink={agencyFbLink} />
      </section>

      {/* Accordion FAQs */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-blue-400" />
          <h2 className="text-xl font-bold text-white">
            {bi('Frequently Asked Questions', 'সাধারণ প্রশ্নোত্তর (FAQ)')}
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.qEn}
                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="text-sm font-bold text-white">
                    {bi(item.qEn, item.qBn)}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-blue-400' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-800 px-5 py-4 text-sm leading-relaxed text-slate-300">
                    {bi(item.aEn, item.aBn)}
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
