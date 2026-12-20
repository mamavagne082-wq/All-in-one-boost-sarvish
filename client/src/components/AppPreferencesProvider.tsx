'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { fetchSettings } from '@/lib/api';

export type Language = 'en' | 'bn';
export type ThemeMode = 'dark' | 'light';
export type CurrencyMode = 'BDT' | 'USD';

interface AppPreferencesContextValue {
  lang: Language;
  theme: ThemeMode;
  currency: CurrencyMode;
  usdRate: number;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  setCurrency: (next: CurrencyMode) => void;
  toggleCurrency: () => void;
  bi: (en: string, bn: string) => string;
  formatMoney: (amountBDT: number, overrideRate?: number) => string;
}

const LANG_KEY = 'am_boost_lang';
const THEME_KEY = 'am_boost_theme';
const CURRENCY_KEY = 'am_boost_currency';
const PREF_EVENT = 'am-pref-change';

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

function subscribePreferences(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(PREF_EVENT, onStoreChange);
  window.addEventListener('storage', onStoreChange);
  return () => {
    window.removeEventListener(PREF_EVENT, onStoreChange);
    window.removeEventListener('storage', onStoreChange);
  };
}

function getLangSnapshot(): Language {
  try {
    const val = window.localStorage.getItem(LANG_KEY);
    return val === 'bn' ? 'bn' : 'en';
  } catch {
    return 'en';
  }
}

function getThemeSnapshot(): ThemeMode {
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function getCurrencySnapshot(): CurrencyMode {
  try {
    const val = window.localStorage.getItem(CURRENCY_KEY);
    return val === 'USD' ? 'USD' : 'BDT';
  } catch {
    return 'BDT';
  }
}

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore<Language>(subscribePreferences, getLangSnapshot, () => 'en');
  const theme = useSyncExternalStore<ThemeMode>(subscribePreferences, getThemeSnapshot, () => 'dark');
  const currency = useSyncExternalStore<CurrencyMode>(
    subscribePreferences,
    getCurrencySnapshot,
    () => 'BDT'
  );
  const [usdRate, setUsdRate] = useState<number>(130);

  useEffect(() => {
    const syncRate = () => {
      fetchSettings()
        .then((res) => {
          if (res.settings?.usdRate && Number.isFinite(res.settings.usdRate)) {
            setUsdRate(res.settings.usdRate);
          }
        })
        .catch(() => {});
    };
    const timer = window.setTimeout(syncRate, 0);
    window.addEventListener('am-settings-updated', syncRate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('am-settings-updated', syncRate);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dataset.lang = lang;
    root.dataset.theme = theme;
    root.dataset.currency = currency;
    root.classList.toggle('light', theme === 'light');
    root.classList.toggle('dark', theme === 'dark');
  }, [lang, theme, currency]);

  const setLang = useCallback((next: Language) => {
    try {
      window.localStorage.setItem(LANG_KEY, next);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    const next: Language = getLangSnapshot() === 'en' ? 'bn' : 'en';
    setLang(next);
  }, [setLang]);

  const setTheme = useCallback((next: ThemeMode) => {
    try {
      window.localStorage.setItem(THEME_KEY, next);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = getThemeSnapshot() === 'dark' ? 'light' : 'dark';
    setTheme(next);
  }, [setTheme]);

  const setCurrency = useCallback((next: CurrencyMode) => {
    try {
      window.localStorage.setItem(CURRENCY_KEY, next);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleCurrency = useCallback(() => {
    const next: CurrencyMode = getCurrencySnapshot() === 'BDT' ? 'USD' : 'BDT';
    setCurrency(next);
  }, [setCurrency]);

  const bi = useCallback((en: string, bn: string) => (lang === 'bn' ? bn : en), [lang]);

  const formatMoney = useCallback(
    (amountBDT: number, overrideRate?: number) => {
      const bdt = Number(amountBDT) || 0;
      if (currency === 'USD') {
        const rate = overrideRate && overrideRate > 0 ? overrideRate : usdRate || 130;
        const usd = bdt / rate;
        return `$${usd.toFixed(2)}`;
      }
      return `৳${Math.round(bdt).toLocaleString()}`;
    },
    [currency, usdRate]
  );

  return (
    <AppPreferencesContext.Provider
      value={{
        lang,
        theme,
        currency,
        usdRate,
        setLang,
        toggleLang,
        setTheme,
        toggleTheme,
        setCurrency,
        toggleCurrency,
        bi,
        formatMoney,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function usePreferences(): AppPreferencesContextValue {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    return {
      lang: 'en',
      theme: 'dark',
      currency: 'BDT',
      usdRate: 130,
      setLang: () => {},
      toggleLang: () => {},
      setTheme: () => {},
      toggleTheme: () => {},
      setCurrency: () => {},
      toggleCurrency: () => {},
      bi: (en: string) => en,
      formatMoney: (bdt: number) => `৳${Math.round(Number(bdt) || 0).toLocaleString()}`,
    };
  }
  return ctx;
}
