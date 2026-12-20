'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Globe,
  Layers,
  MessageCircle,
  Send,
  ShieldCheck,
  Tag,
  Target,
  UserPlus,
} from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { DisclaimerBanner } from '@/components/LegalDisclaimer';
import { DynamicComboShowcase } from '@/components/DynamicComboShowcase';
import { BudgetEstimator } from '@/components/BudgetEstimator';
import { PlatformIcon } from '@/components/PlatformIcon';
import {
  AgencySettings,
  AuthUser,
  DEFAULT_SETTINGS,
  fetchSettings,
  getStoredToken,
  getStoredUser,
} from '@/lib/api';

const SERVICES = [
  {
    slug: 'facebook-boost',
    nameEn: 'Facebook Ads Campaign & Boost',
    nameBn: 'ফেসবুক অ্যাডস ক্যাম্পেইন ও বুস্ট',
    tagEn: 'Flagship Service',
    tagBn: 'প্রধান সার্ভিস',
    descEn:
      'Targeted Facebook post, video, job offer, inbox message, and lead generation ads with full country, age, gender, and niche controls.',
    descBn:
      'সম্পূর্ণ দেশ, এলাকা, বয়স, জেন্ডার এবং অডিয়েন্স নিশ টার্গেটিংসহ ফেসবুক পোস্ট, ভিডিও, জব অফার, ইনবক্স মেসেজ ও লিড অ্যাড বুস্ট।',
    highlight: true,
  },
  {
    slug: 'youtube-boost',
    nameEn: 'YouTube Video Boost',
    nameBn: 'ইউটিউব ভিডিও বুস্ট',
    tagEn: 'Views & Discovery',
    tagBn: 'ভিউ ও গ্রোথ',
    descEn:
      'Promote long-form videos, music releases, and Shorts to real viewers for stronger watch velocity and channel growth.',
    descBn:
      'লং ভিডিও, মিউজিক রিলিজ ও ইউটিউব শর্টস আসল দর্শকদের কাছে পৌঁছে দিয়ে চ্যানেলের ভিউ ও সাবস্ক্রাইবার বাড়ান।',
    highlight: false,
  },
  {
    slug: 'tiktok-boost',
    nameEn: 'TikTok Spark & Video Boost',
    nameBn: 'টিকটক স্পার্ক ও ভিডিও বুস্ট',
    tagEn: 'Viral Reach',
    tagBn: 'ভাইরাল রিচ',
    descEn:
      'Accelerate TikTok engagement, profile visits, and e-commerce conversions across targeted demographics.',
    descBn:
      'টার্গেটেড দর্শকদের মাঝে টিকটক এনগেজমেন্ট, প্রোফাইল ভিজিট ও অনলাইন সেলস দ্রুত বৃদ্ধি করুন।',
    highlight: false,
  },
  {
    slug: 'fb-followers',
    nameEn: 'Facebook Followers, Likes & Views',
    nameBn: 'ফেসবুক ফলোয়ার, লাইক ও ভিডিও ভিউজ',
    tagEn: '1K – 20K+ Packs',
    tagBn: '১K – ২০K+ প্যাকেজ',
    descEn:
      'Order exact 1K, 2K, 5K, 10K, 20K or unlimited Facebook Page/Profile followers, post reactions, or video views with instant BDT pricing.',
    descBn:
      '১K, ২K, ৫K, ১০K, ২০K বা যেকোনো পরিমাণ ফেসবুক পেজ/প্রোফাইল ফলোয়ার, পোস্ট লাইক ও ভিডিও ভিউজ সরাসরি লিংক দিয়ে অর্ডার করুন।',
    highlight: false,
  },
  {
    slug: 'group-promo',
    nameEn: 'Paid Facebook Group Promotions',
    nameBn: 'পেইড ফেসবুক গ্রুপ প্রমোশন',
    tagEn: 'Community Reach',
    tagBn: 'কমিউনিটি রিচ',
    descEn:
      'Featured pinned posts and high-visibility community promotions across active niche Facebook groups.',
    descBn:
      'সক্রিয় ও নিশ-ভিত্তিক ফেসবুক গ্রুপগুলোতে পিনড পোস্ট ও পেইড কমিউনিটি প্রমোশনের মাধ্যমে দ্রুত রিচ পান।',
    highlight: false,
  },
  {
    slug: 'animation-video',
    nameEn: 'Animation & Facebook Reels Video Making',
    nameBn: 'অ্যানিমেশন ও ফেসবুক রিলস ভিডিও তৈরি',
    tagEn: 'Custom Video Studio',
    tagBn: 'রিলস ও অ্যানিমেশন',
    descEn:
      'Order custom 2D animation, motion graphics, or promo Reels videos by style, category, and minute duration—download finished MP4 directly.',
    descBn:
      'কেমন ভিডিও, কোন ধরন ও কত মিনিটের অ্যানিমেশন বা ফেসবুক রিলস লাগবে তা সিলেক্ট করে অর্ডার করুন—তৈরি হলে ড্যাশবোর্ড থেকেই ডাউনলোড করতে পারবেন।',
    highlight: true,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    titleEn: 'Sign Up & Log In',
    titleBn: 'সাইন আপ ও লগইন',
    descEn: 'Create your AM Boost Service account with Gmail OTP verification and log in securely.',
    descBn: 'জিমেইল OTP ভেরিফিকেশনসহ নাম, ফোন ও পাসওয়ার্ড দিয়ে নিরাপদ অ্যাকাউন্ট খুলুন।',
  },
  {
    step: '02',
    titleEn: 'Pick Any Service',
    titleBn: 'পছন্দের সার্ভিস বেছে নিন',
    descEn: 'Click Facebook Ads Boost, Followers/Views, or Animation Reels Video—clean focused forms per service.',
    descBn: 'ফেসবুক অ্যাড বুস্ট, ফলোয়ার/ভিউজ বা অ্যানিমেশন ভিডিও—প্রতিটি সার্ভিসের আলাদা সহজ ফর্ম পান।',
  },
  {
    step: '03',
    titleEn: 'Target & Pay via TrxID',
    titleBn: 'টার্গেট ও পেমেন্ট',
    descEn: 'Set your link, quantity or audience target, and verify via bKash/Nagad/Rocket/Binance or Wallet.',
    descBn: 'পোস্টের লিংক, পরিমাণ বা অডিয়েন্স টার্গেট দিয়ে বিকাশ/নগদ/রকেট/বাইন্যান্স TrxID দিন।',
  },
  {
    step: '04',
    titleEn: 'Track & Download',
    titleBn: 'লাইভ ট্র্যাক ও ডাউনলোড',
    descEn: 'Track live Ads Manager metrics or download finished Animation/Reels videos directly to post.',
    descBn: 'ড্যাশবোর্ডে লাইভ অ্যাড মেট্রিক্স দেখুন অথবা তৈরি করা অ্যানিমেশন/রিলস ভিডিও ডাউনলোড করুন।',
  },
];

export default function HomePage() {
  const router = useRouter();
  const { bi } = usePreferences();
  const [loggedUser, setLoggedUser] = useState<AuthUser | null>(null);
  const [siteSettings, setSiteSettings] = useState<AgencySettings>(DEFAULT_SETTINGS);
  const [contactLinks, setContactLinks] = useState(DEFAULT_SETTINGS.contactLinks);

  useEffect(() => {
    const sync = () => {
      const u = getStoredUser();
      const t = getStoredToken();
      setLoggedUser(u && t ? u : null);
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener('am-auth-change', sync);
    window.addEventListener('storage', sync);
    fetchSettings()
      .then((res) => {
        if (res.settings) {
          setSiteSettings(res.settings);
          if (res.settings.contactLinks) setContactLinks(res.settings.contactLinks);
        }
      })
      .catch(() => {});
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('am-auth-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  function handleServiceClick(slug: string) {
    const targetPath = `/dashboard?service=${encodeURIComponent(slug)}`;
    const hasSession = Boolean(getStoredToken() && getStoredUser());
    if (hasSession) {
      router.push(targetPath);
    } else {
      router.push(`/signup?next=${encodeURIComponent(targetPath)}`);
    }
  }

  return (
    <div className="relative overflow-hidden">
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        {/* Mandatory Top Agency Disclaimer */}
        <DisclaimerBanner className="mb-8" />

        {/* Editorial Hero */}
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            {bi('AM Boost Service · Dhaka, Bangladesh', 'এএম বুস্ট সার্ভিস · ডিজিটাল মিডিয়া এজেন্সি')}
          </p>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {bi('Premier ', 'প্রফেশনাল ')}
            <span className="text-[#3b82f6] underline decoration-[#1877F2]/50 decoration-4 underline-offset-8">
              {bi('Facebook Boost', 'ফেসবুক বুস্ট')}
            </span>{' '}
            {bi('& Multi-Platform Ad Agency', 'ও মাল্টি-প্ল্যাটফর্ম অ্যাড এজেন্সি')}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300">
            {bi(
              'Launch targeted Facebook Ads, YouTube & TikTok promotions, 1K–20K+ Page Followers, Group Promotions, or custom Animation Reels with transparent BDT billing.',
              'যেকোনো ধরনের Facebook বুস্ট, YouTube/TikTok বুস্ট, ফলোয়ার/ভিউজ, গ্রুপ প্রমোশন অথবা কাস্টম অ্যানিমেশন রিলস ভিডিও সহজেই অর্ডার ও লাইভ ট্র্যাক করুন।'
            )}
          </p>

          {!loggedUser ? (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:from-blue-500 hover:to-indigo-500"
              >
                <UserPlus className="h-4 w-4" />
                <span>{bi('Sign Up to Launch Campaign', 'ক্যাম্পেইন শুরু করতে সাইন আপ করুন')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
              >
                <BarChart3 className="h-4 w-4 text-blue-400" />
                <span>{bi('Login to Ads Manager', 'অ্যাডস ম্যানেজারে লগইন করুন')}</span>
              </Link>
            </div>
          ) : loggedUser.role === 'admin' ? (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-indigo-500 hover:to-blue-500"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{bi('Open Admin Control Center', 'অ্যাডমিন কন্ট্রোল সেন্টার খুলুন')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admin?tab=wallet"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
              >
                <span>{bi('Wallet & User Requests', 'ওয়ালেট ও ইউজার রিকোয়েস্ট')}</span>
              </Link>
            </div>
          ) : (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/dashboard#orders"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-500 hover:to-indigo-500"
              >
                <BarChart3 className="h-4 w-4" />
                <span>{bi('Active & Processing Orders', 'চলমান ও প্রক্রিয়াধীন সার্ভিস দেখুন')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#services"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
              >
                <Layers className="h-4 w-4 text-blue-400" />
                <span>{bi('Choose a Service Below', 'নিচ থেকে সার্ভিস বেছে নিন')}</span>
              </a>
            </div>
          )}

          {/* Direct Support Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-1.5 font-semibold text-indigo-200 hover:bg-indigo-500/25"
            >
              <Tag className="h-3.5 w-3.5" />
              <span>{bi('Live Rate Chart & Pricing', 'লাইভ রেট চার্ট ও প্রাইস')}</span>
            </Link>
            <a
              href={contactLinks.fb}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/40 bg-blue-500/10 px-3.5 py-1.5 font-medium text-blue-300 hover:bg-blue-500/20"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{bi('Agency Facebook Profile', 'এজেন্সি ফেসবুক প্রোফাইল')}</span>
            </a>
            <a
              href={contactLinks.telegram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-3.5 py-1.5 font-medium text-sky-300 hover:bg-sky-500/20"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{bi('Telegram Support', 'টেলিগ্রাম সাপোর্ট')}</span>
            </a>
            <a
              href={contactLinks.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>{bi('WhatsApp Direct', 'হোয়াটসঅ্যাপ ডাইরেক্ট')}</span>
            </a>
          </div>
        </div>

        {/* Interactive Clickable Services Showcase */}
        <div id="services" className="mt-14 scroll-mt-20">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {bi('Agency Services', 'আমাদের সার্ভিসসমূহ')}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {bi(
                  'Click any service card to jump directly into its dedicated setup & order screen.',
                  'যেকোনো সার্ভিস কার্ডে ক্লিক করলেই সরাসরি সেই সার্ভিসের নির্দিষ্ট অর্ডার অপশনে নিয়ে যাবে (লগইন না থাকলে সাইন আপে যাবে)।'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
              >
                <Tag className="h-3.5 w-3.5" />
                <span>{bi('View Rate Chart', 'রেট চার্ট দেখুন')}</span>
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 hover:text-blue-300"
              >
                <span>{bi('Open User Ads Manager', 'ইউজার অ্যাডস ম্যানেজার খুলুন')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((svc) => (
                <button
                  key={svc.slug}
                  type="button"
                  onClick={() => handleServiceClick(svc.slug)}
                  className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition hover:border-blue-500/70 ${
                    svc.highlight
                      ? 'border-blue-500/50 bg-slate-900'
                      : 'border-slate-800 bg-slate-900/90'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-950">
                        <PlatformIcon platform={svc.slug} size={24} />
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          svc.highlight
                            ? 'bg-blue-500 text-white'
                            : 'border border-slate-700 bg-slate-950 text-slate-300'
                        }`}
                      >
                        {bi(svc.tagEn, svc.tagBn)}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-white">
                      {bi(svc.nameEn, svc.nameBn)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {bi(svc.descEn, svc.descBn)}
                    </p>
                  </div>

                  <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-400 group-hover:underline">
                    <span>{bi('Open This Service', 'এই সার্ভিসে যান')}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
            ))}
          </div>
        </div>

        {/* Live Budget Estimator & Interactive Combo Packages */}
        <div className="mt-12">
          <BudgetEstimator settings={siteSettings} />
        </div>
        <DynamicComboShowcase />

        {/* How It Works */}
        <div className="mt-14 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-400">
                <Target className="h-3.5 w-3.5" />
                {bi('Client Onboarding Flow', 'ক্লায়েন্ট অনবোর্ডিং ধাপ')}
              </span>
              <h2 className="mt-1 text-2xl font-bold text-white">
                {bi(
                  'How AM Boost Service Delivers Your Campaign',
                  'AM Boost Service কীভাবে আপনার ক্যাম্পেইন পরিচালনা করে'
                )}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>
                {bi(
                  'Zero-Password Page Advertiser Delegation',
                  'পাসওয়ার্ড ছাড়াই নিরাপদ পেজ এক্সেস সুবিধা'
                )}
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-800 bg-slate-950/75 p-4"
              >
                <span className="font-mono text-xs font-bold text-blue-400">
                  {bi('STEP', 'ধাপ')} {item.step}
                </span>
                <h3 className="mt-2 text-base font-bold text-white">
                  {bi(item.titleEn, item.titleBn)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {bi(item.descEn, item.descBn)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {bi('Country & City Targeting', 'দেশ ও শহর ভিত্তিক টার্গেটিং')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {bi('Custom Reels Animation Videos', 'কাস্টম অ্যানিমেশন ও রিলস ভিডিও')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {bi('bKash · Nagad · Rocket · Binance', 'বিকাশ · নগদ · রকেট · বাইন্যান্স')}
              </span>
            </div>
            <Link
              href={loggedUser ? '/dashboard' : '/signup'}
              className="font-semibold text-blue-400 hover:underline"
            >
              {loggedUser
                ? bi('Open Ad Manager →', 'অ্যাডস ম্যানেজার খুলুন →')
                : bi('Get Started Now →', 'এখনই শুরু করুন →')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
