'use client';

import React, { useState } from 'react';
import { Check, Copy, Hash, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { usePreferences } from './AppPreferencesProvider';
import { CampaignObjective, Platform, generateAdCopy } from '@/lib/api';

interface AiAdCopyGeneratorProps {
  defaultPlatform?: Platform;
  defaultObjective?: CampaignObjective;
  onAttachAdCopy?: (copyText: string) => void;
}

export function AiAdCopyGenerator({
  defaultPlatform = 'Facebook Boost',
  defaultObjective = 'Messages (Inbox/WhatsApp)',
  onAttachAdCopy,
}: AiAdCopyGeneratorProps) {
  const { bi } = usePreferences();
  const [topicOrUrl, setTopicOrUrl] = useState('');
  const [platform, setPlatform] = useState<string>(defaultPlatform);
  const [objective, setObjective] = useState<string>(defaultObjective);
  const [tone, setTone] = useState('Engaging');
  const [language, setLanguage] = useState('English');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{
    headline: string;
    primaryText: string;
    callToAction: string;
    hashtags: string[];
    source: string;
  } | null>(null);

  async function handleGenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCopied(false);

    if (!topicOrUrl.trim()) {
      setError('Enter a post topic, product name, or URL first.');
      return;
    }

    setLoading(true);
    try {
      const res = await generateAdCopy({
        topicOrUrl: topicOrUrl.trim(),
        platform,
        objective,
        tone,
        language,
      });
      setResult(res.adCopy);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate ad copy.');
    } finally {
      setLoading(false);
    }
  }

  function formatFullCopy(): string {
    if (!result) return '';
    return `${result.headline}\n\n${result.primaryText}\n\nCTA: ${result.callToAction}\n${result.hashtags.join(' ')}`;
  }

  async function handleCopyAll() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(formatFullCopy());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="rounded-2xl border border-fuchsia-500/35 bg-slate-900/80 p-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-500/20 text-fuchsia-300">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-white">
              {bi('AI Ad Copy & Hashtag Generator', 'AI অ্যাড কপি ও হ্যাশট্যাগ জেনারেটর')}
            </h2>
            <p className="text-xs text-slate-400">
              {bi(
                'Enter your post topic or URL to generate high-converting headlines, copy, and hashtags automatically.',
                'আপনার পোস্টের বিষয় বা লিংক লিখুন — স্বয়ংক্রিয়ভাবে আকর্ষণীয় হেডলাইন, লেখা এবং হ্যাশট্যাগ তৈরি হবে।'
              )}
            </p>
          </div>
        </div>
        {result && (
          <span className="rounded-full border border-fuchsia-500/40 bg-fuchsia-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-fuchsia-300">
            {bi('Engine:', 'ইঞ্জিন:')} {result.source}
          </span>
        )}
      </div>

      <form onSubmit={handleGenerate} className="mt-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-300">
              {bi('Post Topic or URL *', 'পোস্টের বিষয় বা লিংক *')}
            </label>
            <input
              type="text"
              value={topicOrUrl}
              onChange={(e) => setTopicOrUrl(e.target.value)}
              placeholder={bi(
                'e.g. Eid Fashion Sale 30% Off or https://facebook.com/...',
                'যেমন: ঈদ ফ্যাশন সেল ৩০% ছাড় অথবা https://facebook.com/...'
              )}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              {bi('Platform', 'প্ল্যাটফর্ম')}
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-500"
            >
              <option value="Facebook Boost">Facebook Boost</option>
              <option value="YouTube Boost">YouTube Boost</option>
              <option value="TikTok Boost">TikTok Boost</option>
              <option value="Instagram">Instagram</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Tone</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-500"
            >
              <option value="Engaging">Engaging</option>
              <option value="Urgent / Offer">Urgent / Offer</option>
              <option value="Professional">Professional / Job</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-fuchsia-500"
            >
              <option value="English">English</option>
              <option value="Bengali">Bengali (বাংলা)</option>
              <option value="Bilingual">Bilingual</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>{bi('Goal:', 'লক্ষ্য:')}</span>
            <select
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white"
            >
              <option value="Messages (Inbox/WhatsApp)">Messages (Inbox/WhatsApp)</option>
              <option value="Post Engagement">Post Engagement</option>
              <option value="Video Views">Video Views</option>
              <option value="Lead/Job Offer Promotion">Lead / Job Offer</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-fuchsia-500 hover:to-indigo-500 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
            <span>
              {loading
                ? bi('Generating...', 'তৈরি হচ্ছে...')
                : bi('Generate Ad Copy', 'অ্যাড কপি তৈরি করুন')}
            </span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-5 space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">{result.headline}</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-blue-500"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? bi('Copied', 'কপি হয়েছে') : bi('Copy Copy', 'কপি করুন')}</span>
              </button>
              {onAttachAdCopy && (
                <button
                  type="button"
                  onClick={() => onAttachAdCopy(formatFullCopy())}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-500"
                >
                  <span>{bi('Attach to Campaign', 'ক্যাম্পেইনে যুক্ত করুন')}</span>
                </button>
              )}
            </div>
          </div>

          <p className="whitespace-pre-line leading-relaxed text-slate-300">
            {result.primaryText}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
            <span className="rounded bg-blue-500/15 px-2 py-0.5 font-semibold text-blue-300">
              CTA: {result.callToAction}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {result.hashtags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-fuchsia-300"
                >
                  <Hash className="h-2.5 w-2.5" />
                  {tag.replace(/^#/, '')}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
