'use client';

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from 'react';

export type Language = 'en' | 'bn';
export type ThemeMode = 'dark' | 'light';

interface AppPreferencesContextValue {
  lang: Language;
  theme: ThemeMode;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  bi: (en: string, bn: string) => string;
}

const LANG_KEY = 'am_boost_lang';
const THEME_KEY = 'am_boost_theme';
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

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore<Language>(subscribePreferences, getLangSnapshot, () => 'en');
  const theme = useSyncExternalStore<ThemeMode>(subscribePreferences, getThemeSnapshot, () => 'dark');

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dataset.lang = lang;
    root.dataset.theme = theme;
    root.classList.toggle('light', theme === 'light');
    root.classList.toggle('dark', theme === 'dark');
  }, [lang, theme]);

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

  const bi = useCallback(
    (en: string, bn: string) => (lang === 'bn' ? bn : en),
    [lang]
  );

  return (
    <AppPreferencesContext.Provider
      value={{ lang, theme, setLang, toggleLang, setTheme, toggleTheme, bi }}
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
      setLang: () => {},
      toggleLang: () => {},
      setTheme: () => {},
      toggleTheme: () => {},
      bi: (en: string) => en,
    };
  }
  return ctx;
}
