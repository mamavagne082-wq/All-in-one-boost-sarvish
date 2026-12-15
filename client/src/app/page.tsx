'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Flame,
  Globe,
  Megaphone,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { DisclaimerBanner } from '@/components/LegalDisclaimer';
import { DynamicComboShowcase } from '@/components/DynamicComboShowcase';

const SERVICES = [
  {
    nameEn: 'Facebook Ads Campaign & Boost',
    nameBn: 'ফেসবুক অ্যাডস ক্যাম্পেইন ও বুস্ট',
    tagEn: 'Flagship Service',
    tagBn: 'প্রধান সার্ভিস',
    descEn:
      'Targeted Facebook post, video, job offer, inbox message, and lead generation ads with full country, age, gender, and niche controls.',
    descBn:
      'সম্পূর্ণ দেশ, এলাকা, বয়স, জেন্ডার এবং অডিয়েন্স নিশ টার্গেটিংসহ ফেসবুক পোস্ট, ভিডিও, জব অফার, ইনবক্স মেসেজ ও লিড অ্যাড বুস্ট।',
    icon: Megaphone,
    highlight: true,
  },
  {
    nameEn: 'YouTube Video Boost',
    nameBn: 'ইউটিউব ভিডিও বুস্ট',
    tagEn: 'Views & Discovery',
    tagBn: 'ভিউ ও গ্রোথ',
    descEn:
      'Promote long-form videos, music releases, and Shorts to real viewers for stronger watch velocity and channel growth.',
    descBn:
      'লং ভিডিও, মিউজিক রিলিজ ও ইউটিউব শর্টস আসল দর্শকদের কাছে পৌঁছে দিয়ে চ্যানেলের ভিউ ও সাবস্ক্রাইবার বাড়ান।',
    icon: Video,
    highlight: false,
  },
  {
    nameEn: 'TikTok Spark & Video Boost',
    nameBn: 'টিকটক স্পার্ক ও ভিডিও বুস্ট',
    tagEn: 'Viral Reach',
    tagBn: 'ভাইরাল রিচ',
    descEn:
      'Accelerate TikTok engagement, profile visits, and e-commerce conversions across targeted demographics.',
    descBn:
      'টার্গেটেড দর্শকদের মাঝে টিকটক এনগেজমেন্ট, প্রোফাইল ভিজিট ও অনলাইন সেলস দ্রুত বৃদ্ধি করুন।',
    icon: Flame,
    highlight: false,
  },
  {
    nameEn: 'Facebook Page & Profile Followers',
    nameBn: 'ফেসবুক পেজ ও প্রোফাইল ফলোয়ার',
    tagEn: 'Audience Growth',
    tagBn: 'ফলোয়ার গ্রোথ',
    descEn:
      'Build credible page authority and follower momentum for businesses, creators, and public figures.',
    descBn:
      'ব্যবসা, ক্রিয়েটর ও পাবলিক ফিগারদের জন্য বিশ্বস্ত ফেসবুক পেজ বা প্রোফাইল ফলোয়ার তৈরি করুন।',
    icon: Users,
    highlight: false,
  },
  {
    nameEn: 'Paid Facebook Group Promotions',
    nameBn: 'পেইড ফেসবুক গ্রুপ প্রমোশন',
    tagEn: 'Community Reach',
    tagBn: 'কমিউনিটি রিচ',
    descEn:
      'Featured pinned posts and high-visibility community promotions across active niche Facebook groups.',
    descBn:
      'সক্রিয় ও নিশ-ভিত্তিক ফেসবুক গ্রুপগুলোতে পিনড পোস্ট ও পেইড কমিউনিটি প্রমোশনের মাধ্যমে দ্রুত রিচ পান।',
    icon: TrendingUp,
    highlight: false,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    titleEn: 'Sign Up & Log In',
    titleBn: 'সাইন আপ ও লগইন',
    descEn: 'Create your AM Boost Service account with your name, phone number, email, and password.',
    descBn: 'আপনার নাম, ফোন নম্বর, ইমেইল ও পাসওয়ার্ড দিয়ে প্রথমে একটি অ্যাকাউন্ট তৈরি করুন।',
  },
  {
    step: '02',
    titleEn: 'Grant Page Access',
    titleBn: 'পেজ এক্সেস প্রদান',
    descEn: 'Copy the AM Boost Service Facebook profile link and assign Advertiser or Admin access to your page.',
    descBn: 'আমাদের এজেন্সির ফেসবুক প্রোফাইল লিংক কপি করে আপনার পেজে Advertiser বা Admin এক্সেস দিন।',
  },
  {
    step: '03',
    titleEn: 'Target Audience & Pay',
    titleBn: 'অডিয়েন্স টার্গেট ও পেমেন্ট',
    descEn: 'Set country, city, age range, gender, job/niche keywords, budget (USD/BDT), and submit bKash/Nagad/Rocket/Binance TrxID.',
    descBn: 'দেশ, শহর, বয়স, জেন্ডার, জব/নিশ কিওয়ার্ড, বাজেট সেট করে বিকাশ/নগদ/রকেট/বাইন্যান্স TrxID দিন।',
  },
  {
    step: '04',
    titleEn: 'Track Live Ads Manager',
    titleBn: 'লাইভ অ্যাডস ম্যানেজার ট্র্যাক',
    descEn: 'Monitor Reach, Impressions, Clicks, and live approval updates inside your personal Ads Manager dashboard.',
    descBn: 'আপনার ড্যাশবোর্ডের ভেতর থেকে রিচ, ইম্প্রেশন, ক্লিক এবং লাইভ অ্যাপ্রুভাল স্ট্যাটাস সরাসরি দেখুন।',
  },
];

export default function HomePage() {
  const { bi } = usePreferences();

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[580px] bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.24),_transparent_70%)]" />

      <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        {/* Mandatory Top Agency Disclaimer */}
        <DisclaimerBanner className="mb-8" />

        {/* Hero */}
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/35 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-blue-300">
            <Sparkles className="h-3.5 w-3.5 text-blue-400" />
            <span>{bi('AM Boost Service · Digital Ad Agency', 'এএম বুস্ট সার্ভিস · ডিজিটাল অ্যাড এজেন্সি')}</span>
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {bi('Premier ', 'সেরা ')}
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300 bg-clip-text text-transparent">
              {bi('Facebook Boost', 'ফেসবুক বুস্ট')}
            </span>{' '}
            {bi('& Multi-Platform Ad Agency', 'ও মাল্টি-প্ল্যাটফর্ম অ্যাড এজেন্সি')}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {bi(
              'Run any Facebook Boost, YouTube Boost, TikTok Boost, Facebook Followers, and Paid Group Promotion through a complete Meta Ads Manager-style dashboard.',
              'যেকোনো ধরনের Facebook বুস্ট, YouTube বুস্ট, TikTok বুস্ট, Facebook ফলোয়ার এবং পেইড গ্রুপ প্রমোশন করুন সম্পূর্ণ Ads Manager স্টাইল ড্যাশবোর্ডের মাধ্যমে।'
            )}
          </p>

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

          {/* Direct Admin Contact Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            <a
              href="https://facebook.com/am-boost-service"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/40 bg-blue-500/10 px-3.5 py-1.5 font-medium text-blue-300 hover:bg-blue-500/20"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{bi('Admin Facebook Profile', 'অ্যাডমিন ফেসবুক প্রোফাইল')}</span>
            </a>
            <a
              href="https://t.me/amboostservice"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-3.5 py-1.5 font-medium text-sky-300 hover:bg-sky-500/20"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{bi('Telegram Support', 'টেলিগ্রাম সাপোর্ট')}</span>
            </a>
            <a
              href="https://wa.me/8801700000001"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>{bi('WhatsApp Direct', 'হোয়াটসঅ্যাপ ডাইরেক্ট')}</span>
            </a>
          </div>
        </div>

        {/* Services Showcase */}
        <div id="services" className="mt-14 scroll-mt-20">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {bi('Agency Services', 'আমাদের সার্ভিসসমূহ')}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {bi(
                  'Sign up first to access live USD-to-BDT pricing and audience targeting controls.',
                  'লাইভ ডলার-টু-টাকা রেট এবং অডিয়েন্স টার্গেটিং ব্যবহার করতে প্রথমে সাইন আপ করুন।'
                )}
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 hover:text-blue-300"
            >
              <span>{bi('Open User Ads Manager', 'ইউজার অ্যাডস ম্যানেজার খুলুন')}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.nameEn}
                  className={`rounded-2xl border p-5 backdrop-blur transition ${
                    svc.highlight
                      ? 'border-blue-500/60 bg-gradient-to-b from-blue-950/60 to-slate-900/90 shadow-xl shadow-blue-950/30 md:col-span-2 lg:col-span-1'
                      : 'border-slate-800 bg-slate-900/65 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                      <Icon className="h-5 w-5" />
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
              );
            })}
          </div>
        </div>

        {/* Dynamic Combo Packages */}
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
                {bi('Job Offer & Lead Objectives', 'জব অফার ও লিড অবজেক্টিভ')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {bi('bKash · Nagad · Rocket · Binance', 'বিকাশ · নগদ · রকেট · বাইন্যান্স')}
              </span>
            </div>
            <Link href="/signup" className="font-semibold text-blue-400 hover:underline">
              {bi('Get Started Now →', 'এখনই শুরু করুন →')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
