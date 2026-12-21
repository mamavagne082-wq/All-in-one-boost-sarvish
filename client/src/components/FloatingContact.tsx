'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Globe, Headphones, MessageCircle, MessageSquare, Send, X } from 'lucide-react';
import { AgencySettings, DEFAULT_SETTINGS, fetchSettings } from '@/lib/api';
import { usePreferences } from './AppPreferencesProvider';

function FloatingContactInner() {
  const { bi } = usePreferences();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get('view');

  const [open, setOpen] = useState(false);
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

  // Hide floating support widget while user is actively using the embedded Dashboard Live Chat
  if (pathname === '/dashboard' && (view === 'chat' || view === 'orders')) {
    return null;
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2.5">
      {open && (
        <div className="w-56 overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 p-2 shadow-xl">
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {bi('Direct Support Desk', 'সরাসরি যোগাযোগ')}
          </div>
          <Link
            href="/dashboard?view=chat"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-blue-300 hover:bg-slate-800 hover:text-white"
          >
            <MessageSquare className="h-4 w-4 text-blue-400" />
            <span>{bi('Dashboard Live Chat', 'ড্যাশবোর্ড লাইভ চ্যাট')}</span>
          </Link>
          <a
            href={links.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            <MessageCircle className="h-4 w-4 text-emerald-400" />
            <span>{bi('WhatsApp Support', 'হোয়াটসঅ্যাপ')}</span>
          </a>
          <a
            href={links.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            <Send className="h-4 w-4 text-sky-400" />
            <span>{bi('Telegram Desk', 'টেলিগ্রাম')}</span>
          </a>
          <a
            href={links.fb}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            <Globe className="h-4 w-4 text-blue-400" />
            <span>{bi('Facebook Page', 'ফেসবুক পেজ')}</span>
          </a>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={bi('Toggle Support Contact', 'সাপোর্ট যোগাযোগ খুলুন')}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-700 bg-[#1877F2] px-4 text-xs font-bold text-white shadow-lg transition hover:bg-[#166FE5]"
      >
        {open ? <X className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
        <span>{bi('Support', 'সাপোর্ট')}</span>
      </button>
    </div>
  );
}

export function FloatingContact() {
  return (
    <Suspense fallback={null}>
      <FloatingContactInner />
    </Suspense>
  );
}
