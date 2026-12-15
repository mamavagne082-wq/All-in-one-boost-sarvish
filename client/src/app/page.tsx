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
import { DisclaimerBanner } from '@/components/LegalDisclaimer';
import { DynamicComboShowcase } from '@/components/DynamicComboShowcase';

const SERVICES = [
  {
    name: 'Facebook Ads Campaign & Boost',
    tag: 'Flagship Service',
    desc: 'Targeted Facebook post, video, job offer, inbox message, and lead generation ads with full country, age, gender, and niche controls.',
    icon: Megaphone,
    highlight: true,
  },
  {
    name: 'YouTube Video Boost',
    tag: 'Views & Discovery',
    desc: 'Promote long-form videos, music releases, and Shorts to real viewers for stronger watch velocity and channel growth.',
    icon: Video,
    highlight: false,
  },
  {
    name: 'TikTok Spark & Video Boost',
    tag: 'Viral Reach',
    desc: 'Accelerate TikTok engagement, profile visits, and e-commerce conversions across targeted demographics.',
    icon: Flame,
    highlight: false,
  },
  {
    name: 'Facebook Page & Profile Followers',
    tag: 'Audience Growth',
    desc: 'Build credible page authority and follower momentum for businesses, creators, and public figures.',
    icon: Users,
    highlight: false,
  },
  {
    name: 'Paid Facebook Group Promotions',
    tag: 'Community Reach',
    desc: 'Featured pinned posts and high-visibility community promotions across active niche Facebook groups.',
    icon: TrendingUp,
    highlight: false,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Sign Up & Log In',
    desc: 'Create your AM Boost Service account with your name, phone number, email, and password.',
  },
  {
    step: '02',
    title: 'Grant Page Access',
    desc: 'Copy the AM Boost Service Facebook profile link and assign Advertiser or Admin access to your page.',
  },
  {
    step: '03',
    title: 'Target Audience & Pay',
    desc: 'Set country, city, age range, gender, job/niche keywords, budget (USD/BDT), and submit bKash/Nagad/Rocket/Binance TrxID.',
  },
  {
    step: '04',
    title: 'Track Live Ads Manager',
    desc: 'Monitor Reach, Impressions, Clicks, and live approval updates inside your personal Ads Manager dashboard.',
  },
];

export default function HomePage() {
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
            <span>AM Boost Service · এএম বুস্ট সার্ভিস</span>
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Premier{' '}
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300 bg-clip-text text-transparent">
              Facebook Boost
            </span>{' '}
            &amp; Multi-Platform Ad Agency
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            যেকোনো ধরনের Facebook বুস্ট, YouTube বুস্ট, TikTok বুস্ট, Facebook ফলোয়ার এবং পেইড
            গ্রুপ প্রমোশন করুন সম্পূর্ণ Ads Manager স্টাইল ড্যাশবোর্ডের মাধ্যমে।
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:from-blue-500 hover:to-indigo-500"
            >
              <UserPlus className="h-4 w-4" />
              <span>Sign Up to Launch Campaign</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
            >
              <BarChart3 className="h-4 w-4 text-blue-400" />
              <span>Login to Ads Manager</span>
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
              <span>Admin Facebook Profile</span>
            </a>
            <a
              href="https://t.me/amboostservice"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 px-3.5 py-1.5 font-medium text-sky-300 hover:bg-sky-500/20"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Telegram Support</span>
            </a>
            <a
              href="https://wa.me/8801700000001"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp Direct</span>
            </a>
          </div>
        </div>

        {/* Services Showcase */}
        <div id="services" className="mt-14 scroll-mt-20">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-white">
                Agency Services · আমাদের সার্ভিসসমূহ
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Sign up first to access live USD-to-BDT pricing and audience targeting controls.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 hover:text-blue-300"
            >
              <span>Open User Ads Manager</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.name}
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
                      {svc.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">{svc.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{svc.desc}</p>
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
                Client Onboarding Flow
              </span>
              <h2 className="mt-1 text-2xl font-bold text-white">
                How AM Boost Service Delivers Your Campaign
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Zero-Password Page Advertiser Delegation</span>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-800 bg-slate-950/75 p-4"
              >
                <span className="font-mono text-xs font-bold text-blue-400">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 text-base font-bold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Country &amp; City Targeting
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Job Offer &amp; Lead Objectives
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                bKash · Nagad · Rocket · Binance
              </span>
            </div>
            <Link
              href="/signup"
              className="font-semibold text-blue-400 hover:underline"
            >
              Get Started Now →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
