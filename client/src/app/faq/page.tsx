'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  ExternalLink,
  Flame,
  HelpCircle,
  Megaphone,
  PlayCircle,
  TrendingUp,
  Users,
  Video,
} from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { AgencySettings, DEFAULT_SETTINGS, fetchSettings } from '@/lib/api';
import { PageAccessVisualGuide } from '@/components/PageAccessVisualGuide';

type GuideTabKey =
  | 'all'
  | 'facebookBoost'
  | 'youtubeBoost'
  | 'tiktokBoost'
  | 'fbFollowers'
  | 'groupPromo'
  | 'animationVideo';

type ServiceGuideKey = Exclude<GuideTabKey, 'all'>;

interface ServiceGuideSpec {
  key: ServiceGuideKey;
  slug: string;
  titleEn: string;
  titleBn: string;
  badgeEn: string;
  badgeBn: string;
  summaryEn: string;
  summaryBn: string;
  stepsEn: string[];
  stepsBn: string[];
  requiredInputsEn: string;
  requiredInputsBn: string;
  icon: typeof Megaphone;
}

const SERVICE_GUIDES: ServiceGuideSpec[] = [
  {
    key: 'facebookBoost',
    slug: 'facebook-boost',
    titleEn: 'Facebook Ads Campaign & Post Boost',
    titleBn: 'ফেসবুক অ্যাডস ক্যাম্পেইন ও বুস্ট গাইডলাইন',
    badgeEn: 'Flagship Service',
    badgeBn: 'প্রধান সার্ভিস',
    summaryEn:
      'Learn how to grant safe Advertiser / Task Access to our Agency Facebook profile without sharing your password, set your target country/age/niche, and track real-time Meta Insights.',
    summaryBn:
      'পাসওয়ার্ড ছাড়াই কীভাবে নিরাপদে আপনার ফেসবুক পেজের Advertiser / Task এক্সেস আমাদের এজেন্সি প্রোফাইলে দেবেন এবং দেশ, বয়স ও নিশ টার্গেটিং সেট করবেন তা এখানে দেখুন।',
    stepsEn: [
      'Copy the current AM Boost Service Agency Profile URL from Ad Manager or the box below.',
      'Open your Facebook Page → Settings & Privacy → Settings → Page Setup / Page Access and grant Advertiser or Task Access.',
      'In Ad Manager, choose "Facebook Ads Campaign & Boost", paste your Post URL, pick Country/Area, Age, Gender & Niche.',
      'Check "I have granted Page Access", submit payment via Wallet or bKash/Nagad/Rocket/Binance TrxID.',
    ],
    stepsBn: [
      'অ্যাড ম্যানেজার বা নিচের বক্স থেকে AM Boost Service-এর বর্তমান ফেসবুক প্রোফাইল লিংক কপি করুন।',
      'আপনার ফেসবুক পেজ → Settings → Page Access-এ গিয়ে আমাদের প্রোফাইলে Advertiser / Task এক্সেস দিন।',
      'অ্যাড ম্যানেজার থেকে "Facebook Ads Campaign & Boost" সিলেক্ট করে পোস্টের লিংক, দেশ, এলাকা, বয়স ও অডিয়েন্স নিশ দিন।',
      'পেজ এক্সেস টিক দিয়ে ওয়ালেট ব্যালেন্স বা বিকাশ/নগদ/রকেট/বাইন্যান্স TrxID দিয়ে অর্ডার সাবমিট করুন।',
    ],
    requiredInputsEn: 'Facebook Post URL + Page Advertiser Access + Target Country/Age/Budget.',
    requiredInputsBn: 'ফেসবুক পোস্টের লিংক + পেজের Advertiser এক্সেস + টার্গেট দেশ/বয়স/বাজেট।',
    icon: Megaphone,
  },
  {
    key: 'youtubeBoost',
    slug: 'youtube-boost',
    titleEn: 'YouTube Video & Shorts Boost',
    titleBn: 'ইউটিউব ভিডিও ও শর্টস বুস্ট গাইডলাইন',
    badgeEn: 'Views & Discovery',
    badgeBn: 'ভিউ ও গ্রোথ',
    summaryEn:
      'Promote long-form YouTube videos or Shorts to real targeted audiences via Google Ads / Discovery campaigns—zero channel login required.',
    summaryBn:
      'চ্যানেলের কোনো পাসওয়ার্ড বা এক্সেস ছাড়াই শুধুমাত্র ভিডিও লিংকের মাধ্যমে আসল দর্শকদের কাছে আপনার ইউটিউব ভিডিও বা শর্টস বুস্ট করুন।',
    stepsEn: [
      'Make sure your YouTube video or Short is set to Public or Unlisted (not Private) and Embedding is enabled.',
      'Open Ad Manager → select "YouTube Boost", paste your exact YouTube video link.',
      'Choose target Country, Language/Niche keywords, USD/BDT budget, and campaign duration.',
      'Track views, impressions, and cost per result directly inside your Ad Manager dashboard.',
    ],
    stepsBn: [
      'আপনার ইউটিউব ভিডিও বা শর্টসটি অবশ্যই Public থাকা নিশ্চিত করুন।',
      'অ্যাড ম্যানেজার থেকে "YouTube Boost" সিলেক্ট করে ইউটিউব ভিডিওর সঠিক লিংক পেস্ট করুন।',
      'টার্গেট দেশ, কিওয়ার্ড, বাজেট এবং মেয়াদ সিলেক্ট করে পেমেন্ট সম্পন্ন করুন।',
      'অ্যাড ম্যানেজার ড্যাশবোর্ড থেকেই আপনার ক্যাম্পেইনের অবস্থা ও ফলাফল লাইভ দেখুন।',
    ],
    requiredInputsEn: 'Public YouTube Video or Shorts URL + Target Country & Budget.',
    requiredInputsBn: 'পাবলিক ইউটিউব ভিডিও বা শর্টস লিংক + টার্গেট দেশ ও বাজেট।',
    icon: Video,
  },
  {
    key: 'tiktokBoost',
    slug: 'tiktok-boost',
    titleEn: 'TikTok Spark & Video Boost',
    titleBn: 'টিকটক স্পার্ক ও ভিডিও বুস্ট গাইডলাইন',
    badgeEn: 'Viral Reach',
    badgeBn: 'ভাইরাল রিচ',
    summaryEn:
      'Boost TikTok product ads, business clips, or creator videos to targeted buyers across Bangladesh or global markets.',
    summaryBn:
      'টার্গেটেড কাস্টমার বা দর্শকদের কাছে আপনার টিকটক ভিডিও ও অনলাইন শপ প্রমোট করার নিয়ম।',
    stepsEn: [
      'Copy the public share link of your TikTok video (or generate a Spark Ad code if using your own profile identity).',
      'Select "TikTok Boost" inside Ad Manager and paste the video URL.',
      'Select objective (Video Views, Post Engagement, or Messages/Leads) and audience age/country.',
      'Complete payment and monitor delivery status in real time.',
    ],
    stepsBn: [
      'আপনার পাবলিক টিকটক ভিডিওর শেয়ার লিংক কপি করুন।',
      'অ্যাড ম্যানেজারে "TikTok Boost" বেছে নিয়ে ভিডিও লিংক পেস্ট করুন।',
      'লক্ষ্য (ভিডিও ভিউ / মেসেজ / এনগেজমেন্ট) ও টার্গেট অডিয়েন্স সিলেক্ট করে পেমেন্ট করুন।',
      'অর্ডার স্ট্যাটাস এবং ফলাফল সরাসরি ড্যাশবোর্ডে দেখতে পাবেন।',
    ],
    requiredInputsEn: 'Public TikTok Video URL + Target Region/Age + Budget.',
    requiredInputsBn: 'পাবলিক টিকটক ভিডিও লিংক + টার্গেট এলাকা/বয়স ও বাজেট।',
    icon: Flame,
  },
  {
    key: 'fbFollowers',
    slug: 'fb-followers',
    titleEn: 'Facebook Followers, Likes & Video Views',
    titleBn: 'ফেসবুক ফলোয়ার, লাইক ও ভিডিও ভিউজ গাইডলাইন',
    badgeEn: '1K – 20K+ Packs',
    badgeBn: '১K – ২০K+ প্যাকেজ',
    summaryEn:
      'Fast fixed-price growth packs for Facebook Pages, Profiles, Post Likes/Reactions, and Video/Reels Views. Zero Page Admin access needed!',
    summaryBn:
      'কোনো পেজ এক্সেস ছাড়াই শুধুমাত্র লিংক দিয়ে নির্দিষ্ট দামে ১K থেকে ২০K+ বা আনলিমিটেড ফলোয়ার, লাইক ও ভিউজ নেওয়ার নিয়ম।',
    stepsEn: [
      'Select "Followers / Likes / Views" in Ad Manager—choose Package Type (Followers, Likes/Reactions, or Video Views).',
      'Pick 1K, 2K, 3K, 4K, 5K, 10K, 20K or enter any custom quantity.',
      'Ensure your Facebook Page, Profile Follow button, or Post is set to Public so delivery can start.',
      'Paste the exact Page/Profile/Post link and submit using Wallet or bKash/Nagad/Rocket/Binance.',
    ],
    stepsBn: [
      'অ্যাড ম্যানেজার থেকে "Followers / Likes / Views" সিলেক্ট করে কোনটি নিবেন (ফলোয়ার, লাইক/রিঅ্যাকশন নাকি ভিউজ) তা বেছে নিন।',
      '১K, ২K, ৩K, ৪K, ৫K, ১০K, ২০K বা যেকোনো কাস্টম পরিমাণ লিখুন—দাম অটোমেটিক দেখাবে।',
      'খেয়াল রাখুন আপনার ফেসবুক পেজ, প্রোফাইল ফলো বাটন অথবা পোস্টটি যেন Public করা থাকে।',
      'সঠিক লিংক পেস্ট করে ওয়ালেট বা বিকাশ/নগদ TrxID দিয়ে অর্ডার সম্পন্ন করুন।',
    ],
    requiredInputsEn: 'Public Page / Profile / Post Link + Package Type + Quantity.',
    requiredInputsBn: 'পাবলিক পেজ / প্রোফাইল / পোস্ট লিংক + প্যাকেজ ধরন + পরিমাণ।',
    icon: Users,
  },
  {
    key: 'groupPromo',
    slug: 'group-promo',
    titleEn: 'Paid Facebook Group Promotions',
    titleBn: 'পেইড ফেসবুক গ্রুপ প্রমোশন গাইডলাইন',
    badgeEn: 'Community Reach',
    badgeBn: 'কমিউনিটি রিচ',
    summaryEn:
      'Share and pin your business offers, job posts, or product promotions across high-engagement niche Facebook groups.',
    summaryBn:
      'সক্রিয় ও নির্দিষ্ট নিশ-ভিত্তিক ফেসবুক গ্রুপে আপনার পোস্ট পিন ও শেয়ারের মাধ্যমে দ্রুত অর্গানিক রিচ পাওয়ার নিয়ম।',
    stepsEn: [
      'Prepare a clear public Facebook post with your product/job offer details and contact info.',
      'Open "Group Promotion" inside Ad Manager and choose how many group shares/promos you want.',
      'Mention your preferred group niche (e.g., Buy & Sell, Job Seekers, Fashion, Local City groups) and paste your Post URL.',
      'Once approved by Admin, your post is promoted across targeted communities.',
    ],
    stepsBn: [
      'প্রথমে আপনার ফেসবুক পেজ বা আইডি থেকে বিস্তারিত বিবরণসহ একটি পাবলিক পোস্ট করুন।',
      'অ্যাড ম্যানেজারে "Group Promotion" সিলেক্ট করে কতটি গ্রুপে প্রমোট করবেন তা নির্বাচন করুন।',
      'গ্রুপের ধরন (যেমন: Buy & Sell, চাকরি, ফ্যাশন) লিখে পোস্টের লিংক পেস্ট করে সাবমিট করুন।',
      'অ্যাডমিন যাচাই করে টার্গেটেড গ্রুপগুলোতে আপনার পোস্টটি প্রমোট করে দেবেন।',
    ],
    requiredInputsEn: 'Public Post URL + Number of Group Promos + Target Niche Note.',
    requiredInputsBn: 'পাবলিক পোস্টের লিংক + কতটি গ্রুপ প্রমোশন + গ্রুপ ক্যাটাগরি নোট।',
    icon: TrendingUp,
  },
  {
    key: 'animationVideo',
    slug: 'animation-video',
    titleEn: 'Animation & Facebook Reels Video Making',
    titleBn: 'অ্যানিমেশন ও ফেসবুক রিলস ভিডিও তৈরি গাইডলাইন',
    badgeEn: 'Custom Video Studio',
    badgeBn: 'রিলস ও অ্যানিমেশন',
    summaryEn:
      'Order custom 2D animations, motion graphics, product commercials, or Facebook Reels made by AM Boost Service—and download the finished video straight from your dashboard.',
    summaryBn:
      'আপনার ব্যবসা, প্রোডাক্ট বা জব অফারের জন্য পছন্দমতো ২D অ্যানিমেশন বা ফেসবুক রিলস তৈরি করে নেওয়ার নিয়ম—তৈরি হলে ড্যাশবোর্ড থেকেই ডাউনলোড করতে পারবেন।',
    stepsEn: [
      'Choose "Animation & Reels Video" inside Ad Manager.',
      'Select Video Style (2D Cartoon, Motion Graphics Reel, Product Ad, etc.), Category (Facebook Reels, E-Commerce, etc.), and Duration in minutes.',
      'Write a detailed description of text overlays, voiceover language, product offer, or script in the Script box.',
      'Once our studio uploads your completed video, a green "Download Video" button appears right in your Dashboard so you can download and post anywhere!',
    ],
    stepsBn: [
      'অ্যাড ম্যানেজার থেকে "Animation & Reels Video" সিলেক্ট করুন।',
      'কেমন ভিডিও চাই (ভিডিও স্টাইল), কোন ধরনের ভিডিও (যেমন Facebook Reels) এবং কত মিনিটের ভিডিও হবে তা নির্বাচন করুন।',
      'স্ক্রিপ্ট বক্সে ভিডিওতে কী কী লেখা, ভয়েসওভার বা পণ্যের বিবরণ থাকবে তা পরিষ্কারভাবে লিখুন।',
      'ভিডিও তৈরি হয়ে গেলে আপনার ড্যাশবোর্ডের অর্ডার টেবিলেই সবুজ "ভিডিও ডাউনলোড" বাটন চলে আসবে—সেখান থেকে ডাউনলোড করে যেকোনো জায়গায় পোস্ট করতে পারবেন।',
    ],
    requiredInputsEn: 'Video Style + Category + Minute Duration + Detailed Script/Topic Notes.',
    requiredInputsBn: 'ভিডিও স্টাইল + ক্যাটাগরি + কত মিনিট + বিস্তারিত স্ক্রিপ্ট/বিবরণ।',
    icon: Clapperboard,
  },
];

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
    aEn: 'Most TrxID verifications are approved within 5–20 minutes during agency hours. You can also deposit funds into your Wallet via Admin for instant 1-click auto-deduct orders.',
    aBn: 'অফিস টাইমে সাধারণত ৫–২০ মিনিটের মধ্যেই TrxID ভেরিফিকেশন সম্পন্ন হয়। এছাড়া ওয়ালেটে ব্যালেন্স থাকলে ১-ক্লিকে অটোমেটিক পেমেন্ট হয়।',
  },
  {
    qEn: 'Where do I download my custom Animation or Facebook Reels video?',
    qBn: 'তৈরি করা অ্যানিমেশন বা ফেসবুক রিলস ভিডিও কোথা থেকে ডাউনলোড করবো?',
    aEn: 'As soon as AM Boost Service finishes your Animation/Reels order, a green "Download Video" button appears directly on that order in your Ad Manager dashboard.',
    aBn: 'অ্যাডমিন আপনার অ্যানিমেশন ভিডিও আপলোড করার সাথে সাথেই আপনার Ad Manager ড্যাশবোর্ডের অর্ডার সারিতে সবুজ "ভিডিও ডাউনলোড" বাটন চলে আসে।',
  },
  {
    qEn: 'Who is responsible for boosted job offers or promotional post content?',
    qBn: 'বুস্ট করা চাকরির বিজ্ঞপ্তি বা যেকোনো পোস্টের কনটেন্টের দায় কার?',
    aEn: 'As stated in our mandatory Agency Notice, AM Boost Service acts strictly as a paid media-buying and promotion agency. Clients remain 100% responsible for their ad content, claims, and compliance with platform policies.',
    aBn: 'আমাদের বাধ্যতামূলক বিজ্ঞপ্তি অনুযায়ী, AM Boost Service কেবল একটি পেইড প্রমোশন এজেন্সি। পোস্টের বিষয়বস্তু, দাবি ও প্ল্যাটফর্ম নীতিমালার শতভাগ দায় ক্লায়েন্টের।',
  },
];

function extractYoutubeId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace(/^\/+/, '').split('/')[0] || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/shorts/')) {
        return parsed.pathname.replace('/shorts/', '').split('/')[0] || null;
      }
      return parsed.searchParams.get('v');
    }
  } catch {
    return null;
  }
  return null;
}

export default function FaqPage() {
  const { bi } = usePreferences();
  const [settings, setSettings] = useState<AgencySettings>(DEFAULT_SETTINGS);
  const [activeGuide, setActiveGuide] = useState<GuideTabKey>('all');
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    let cancelled = false;
    fetchSettings()
      .then((res) => {
        if (!cancelled && res.settings) {
          setSettings(res.settings);
        }
      })
      .catch(() => {
        // Keep default fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleGuides =
    activeGuide === 'all'
      ? SERVICE_GUIDES
      : SERVICE_GUIDES.filter((g) => g.key === activeGuide);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
            <BookOpen className="h-3.5 w-3.5" />
            {bi('AM Boost Service Guide & Tutorial Center', 'AM Boost Service গাইডলাইন ও টিউটোরিয়াল কেন্দ্র')}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
            {bi(
              'Service Guidelines, Video Tutorials & FAQs',
              'প্রতিটি সার্ভিসের গাইডলাইন, ভিডিও টিউটোরিয়াল ও প্রশ্নোত্তর'
            )}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {bi(
              'Choose any service tab below for step-by-step setup instructions, required links, visual Page Access walkthroughs, and YouTube video guides.',
              'যেকোনো সার্ভিস সিলেক্ট করে জেনে নিন কীভাবে অর্ডার দেবেন, কী কী লিংক দিতে হবে, কীভাবে পেজ এক্সেস দেবেন এবং ইউটিউব ভিডিও টিউটোরিয়াল দেখুন।'
            )}
          </p>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <span>{bi('Open Ad Manager', 'অ্যাড ম্যানেজার খুলুন')}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Per-Service Guideline Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveGuide('all')}
          className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
            activeGuide === 'all'
              ? 'border-blue-500 bg-blue-600 text-white'
              : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
          }`}
        >
          {bi('All Service Guidelines', 'সকল সার্ভিসের গাইডলাইন')}
        </button>
        {SERVICE_GUIDES.map((g) => {
          const Icon = g.icon;
          const active = activeGuide === g.key;
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => setActiveGuide(g.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{bi(g.titleEn, g.titleBn)}</span>
            </button>
          );
        })}
      </div>

      {/* Visual Guide for Facebook Page Access (Shown on 'all' or 'facebookBoost') */}
      {(activeGuide === 'all' || activeGuide === 'facebookBoost') && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white">
            {bi(
              'Visual Guide: Granting Facebook Page Advertiser Access',
              'ভিজ্যুয়াল গাইড: ফেসবুক পেজে Advertiser এক্সেস দেওয়ার নিয়ম'
            )}
          </h2>
          <PageAccessVisualGuide agencyFbLink={settings.agencyFbLink} />
        </section>
      )}

      {/* Per-Service Guideline Cards + Admin-Configured YouTube Video Tutorials */}
      <section className="space-y-6">
        {visibleGuides.map((guide) => {
          const Icon = guide.icon;
          const videoUrl = settings.guideVideos?.[guide.key] || '';
          const ytId = extractYoutubeId(videoUrl);

          return (
            <div
              key={guide.key}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold uppercase text-blue-300">
                      {bi(guide.badgeEn, guide.badgeBn)}
                    </span>
                    <h2 className="mt-1 text-lg font-extrabold text-white">
                      {bi(guide.titleEn, guide.titleBn)}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {bi(guide.summaryEn, guide.summaryBn)}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/dashboard?service=${encodeURIComponent(guide.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500"
                >
                  <span>{bi('Order This Service', 'এই সার্ভিস অর্ডার করুন')}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-5 grid gap-5 lg:grid-cols-3">
                <div className="space-y-2.5 lg:col-span-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    {bi('Step-by-Step Instructions', 'ধাপে ধাপে নির্দেশিকা')}
                  </h3>
                  <div className="space-y-2">
                    {(bi('en', 'bn') === 'en' ? guide.stepsEn : guide.stepsBn).map((step, i) => (
                      <div
                        key={step}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs leading-relaxed text-slate-200"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      <strong>{bi('Required from You:', 'যা যা দিতে হবে:')}</strong>{' '}
                      {bi(guide.requiredInputsEn, guide.requiredInputsBn)}
                    </span>
                  </div>
                </div>

                {/* YouTube Video Tutorial Card */}
                <div className="flex flex-col justify-between rounded-xl border border-red-500/30 bg-slate-950 p-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400">
                      <PlayCircle className="h-4 w-4" />
                      {bi('YouTube Video Guide', 'ইউটিউব ভিডিও গাইডলাইন')}
                    </span>
                    {videoUrl ? (
                      <>
                        {ytId && (
                          <a
                            href={videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group relative mt-3 block overflow-hidden rounded-lg border border-slate-800"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                              alt={guide.titleEn}
                              className="h-36 w-full object-cover transition group-hover:scale-105"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40">
                              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white shadow-lg">
                                <PlayCircle className="h-6 w-6" />
                              </span>
                            </div>
                          </a>
                        )}
                        <p className="mt-2.5 text-[11px] text-slate-300">
                          {bi(
                            'Click below to open our official YouTube tutorial video directly on YouTube.',
                            'নিচের বাটনে ক্লিক করে সরাসরি ইউটিউবে অফিশিয়াল টিউটোরিয়াল ভিডিও দেখুন।'
                          )}
                        </p>
                      </>
                    ) : (
                      <p className="mt-3 text-xs leading-relaxed text-slate-400">
                        {bi(
                          'Official YouTube walkthrough video for this service will appear here once linked by AM Boost Admin.',
                          'অ্যাডমিন প্যানেল থেকে এই সার্ভিসের ইউটিউব ভিডিও লিংক যুক্ত করলে এখানে সরাসরি ভিডিও ও বাটন দেখা যাবে।'
                        )}
                      </p>
                    )}
                  </div>

                  {videoUrl && (
                    <a
                      href={videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-500"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>{bi('Watch Video on YouTube', 'ইউটিউবে ভিডিও দেখুন')}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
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
