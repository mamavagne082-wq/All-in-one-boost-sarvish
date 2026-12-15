'use client';

import { useEffect, useState } from 'react';
import { Globe, MessageCircle, Send } from 'lucide-react';
import { AgencySettings, DEFAULT_SETTINGS, fetchSettings } from '@/lib/api';
import { usePreferences } from './AppPreferencesProvider';

export function FloatingContact() {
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
      .catch(() => {
        // Keep defaults when API is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      <a
        href={links.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        title={bi('WhatsApp AM Boost Service', 'হোয়াটসঅ্যাপ AM Boost Service')}
        className="flex items-center gap-2 rounded-full border border-emerald-500/50 bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-900/40 transition hover:bg-emerald-500"
      >
        <MessageCircle className="h-4 w-4" />
        <span className="hidden sm:inline">{bi('WhatsApp', 'হোয়াটসঅ্যাপ')}</span>
      </a>
      <a
        href={links.telegram}
        target="_blank"
        rel="noopener noreferrer"
        title={bi('Telegram AM Boost Service', 'টেলিগ্রাম AM Boost Service')}
        className="flex items-center gap-2 rounded-full border border-sky-500/50 bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-sky-900/40 transition hover:bg-sky-500"
      >
        <Send className="h-4 w-4" />
        <span className="hidden sm:inline">{bi('Telegram', 'টেলিগ্রাম')}</span>
      </a>
      <a
        href={links.fb}
        target="_blank"
        rel="noopener noreferrer"
        title={bi('AM Boost Service Facebook', 'AM Boost Service ফেসবুক')}
        className="flex items-center gap-2 rounded-full border border-blue-500/50 bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-900/40 transition hover:bg-blue-500"
      >
        <Globe className="h-4 w-4" />
        <span className="hidden sm:inline">{bi('Facebook', 'ফেসবুক')}</span>
      </a>
    </div>
  );
}
