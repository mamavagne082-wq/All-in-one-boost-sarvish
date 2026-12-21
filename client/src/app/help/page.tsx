'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Globe,
  Headphones,
  MessageCircle,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { AgencySettings, DEFAULT_SETTINGS, fetchSettings } from '@/lib/api';

export default function HelpServicePage() {
  const { bi } = usePreferences();
  const [links, setLinks] = useState(DEFAULT_SETTINGS.contactLinks);

  useEffect(() => {
    let cancelled = false;
    fetchSettings()
      .then((res) => {
        if (!cancelled && res.settings?.contactLinks) {
          setLinks(res.settings.contactLinks as AgencySettings['contactLinks']);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-blue-500/35 bg-slate-900/80 p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
          <Headphones className="h-3.5 w-3.5" />
          {bi('24/7 Live Agency Support', '২৪/৭ লাইভ এজেন্সি সাপোর্ট')}
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
          {bi(
            '24/7 Help Service — AM Boost Service',
            '২৪/৭ হেল্প সার্ভিস — এএম বুস্ট সার্ভিস'
          )}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
          {bi(
            'Need urgent assistance with Facebook Page Access, payment TrxID verification, follower packages, or custom Animation Reels videos? Our support desk is active 24 hours a day, 7 days a week.',
            'ফেসবুক পেজ এক্সেস, বিকাশ/নগদ/রকেট পেমেন্ট ভেরিফিকেশন, ফলোয়ার প্যাকেজ অথবা অ্যানিমেশন রিলস ভিডিও তৈরিতে যেকোনো সহায়তার জন্য সপ্তাহের ৭ দিন ২৪ ঘণ্টা সরাসরি যোগাযোগ করুন।'
          )}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <a
            href={links.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col justify-between rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 transition hover:border-emerald-400"
          >
            <div>
              <MessageCircle className="h-7 w-7 text-emerald-400" />
              <h2 className="mt-3 text-base font-bold text-white">
                {bi('WhatsApp 24/7 Desk', 'হোয়াটসঅ্যাপ ২৪/৭ সাপোর্ট')}
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                {bi(
                  'Fastest reply for urgent ad boosts, payment verification, and video previews.',
                  'দ্রুত বুস্ট চালু, পেমেন্ট যাচাই ও ভিডিও অর্ডারের জন্য সরাসরি হোয়াটসঅ্যাপে নক দিন।'
                )}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
              {bi('Chat on WhatsApp', 'হোয়াটসঅ্যাপে মেসেজ দিন')} <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </a>

          <a
            href={links.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col justify-between rounded-2xl border border-sky-500/40 bg-sky-500/10 p-5 transition hover:border-sky-400"
          >
            <div>
              <Send className="h-7 w-7 text-sky-400" />
              <h2 className="mt-3 text-base font-bold text-white">
                {bi('Telegram Support', 'টেলিগ্রাম সাপোর্ট')}
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                {bi(
                  'Direct media buyer support for campaign targeting, OTP help, and Reels delivery.',
                  'ক্যাম্পেইন টার্গেটিং, OTP সহায়তা এবং রিলস ভিডিও অর্ডারের জন্য টেলিগ্রাম সাপোর্ট।'
                )}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-sky-300">
              {bi('Open Telegram', 'টেলিগ্রাম খুলুন')} <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </a>

          <a
            href={links.fb}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col justify-between rounded-2xl border border-blue-500/40 bg-blue-500/10 p-5 transition hover:border-blue-400"
          >
            <div>
              <Globe className="h-7 w-7 text-blue-400" />
              <h2 className="mt-3 text-base font-bold text-white">
                {bi('Official Facebook Page', 'অফিশিয়াল ফেসবুক পেজ')}
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                {bi(
                  'Message our agency Facebook page directly or verify our Page Access profile.',
                  'আমাদের অফিশিয়াল ফেসবুক পেজে সরাসরি মেসেজ করুন অথবা এক্সেস লিংক যাচাই করুন।'
                )}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-blue-300">
              {bi('Visit Facebook', 'ফেসবুকে যান')} <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </a>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
          <div className="flex items-center gap-2 text-blue-400">
            <MessageSquare className="h-5 w-5" />
            <h2 className="text-lg font-bold text-white">
              {bi('Direct Dashboard Live Chat', 'ড্যাশবোর্ডের ভেতর সরাসরি লাইভ চ্যাট')}
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {bi(
              'Registered clients can message our team anytime right inside the Ad Manager dashboard and track real-time replies.',
              'অ্যাকাউন্টে লগইন করে Ads Manager ড্যাশবোর্ডের ভেতর থেকেই সরাসরি আমাদের টিমকে মেসেজ পাঠাতে পারবেন।'
            )}
          </p>
          <Link
            href="/dashboard?view=chat"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            <span>{bi('Open Ad Manager Chat', 'ড্যাশবোর্ড চ্যাট খুলুন')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="text-lg font-bold text-white">
              {bi('24/7 Service Guarantee & Guides', '২৪/৭ সার্ভিস গ্যারান্টি ও গাইড')}
            </h2>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {bi(
                'Average response & TrxID verification time: 5–15 minutes (24/7)',
                'গড় রেসপন্স ও পেমেন্ট ভেরিফিকেশন সময়: ৫–১৫ মিনিট (২৪/৭)'
              )}
            </span>
          </p>
          <Link
            href="/faq"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500"
          >
            <span>{bi('Open Visual Page Access Tutorial', 'পেজ এক্সেস টিউটোরিয়াল দেখুন')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
