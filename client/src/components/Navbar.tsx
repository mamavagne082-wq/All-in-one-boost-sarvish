'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  Headphones,
  HelpCircle,
  Home,
  Languages,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import { AuthUser, clearStoredSession, getStoredUser } from '@/lib/api';
import { usePreferences } from './AppPreferencesProvider';
import { BrandLogo } from './BrandLogo';
import { NotificationBell } from './NotificationBell';

const NAV_LINKS = [
  { href: '/', en: 'Home', bn: 'হোম', icon: Home },
  { href: '/#services', en: 'Services', bn: 'সার্ভিস', icon: Layers },
  { href: '/dashboard', en: 'Ad Manager', bn: 'অ্যাড ম্যানেজার', icon: LayoutDashboard },
  { href: '/faq', en: 'FAQ & Guide', bn: 'গাইড ও FAQ', icon: HelpCircle },
  { href: '/help', en: '24/7 Help Service', bn: '২৪/৭ হেল্প সার্ভিস', icon: Headphones },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, theme, toggleTheme, bi } = usePreferences();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMenu = useCallback(() => {
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    const syncUser = () => setUser(getStoredUser());
    syncUser();
    window.addEventListener('am-auth-change', syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener('am-auth-change', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      document.body.style.overflow = '';
      return;
    }

    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  function handleLogout() {
    clearStoredSession();
    setUser(null);
    setMobileOpen(false);
    router.push('/login');
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <BrandLogo />

          {/* Desktop Navigation (visible md and up) */}
          <nav className="hidden items-center gap-1 md:flex lg:gap-1.5">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : !item.href.startsWith('/#') && pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{bi(item.en, item.bn)}</span>
                </Link>
              );
            })}

            {/* Language Switcher (English / বাংলা) + Theme Toggle */}
            <div className="ml-1.5 flex items-center gap-1.5 border-l border-slate-800 pl-2.5">
              <div
                role="group"
                aria-label="Language switcher"
                className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-md px-2 py-1 font-semibold transition ${
                    lang === 'en'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`rounded-md px-2 py-1 font-semibold transition ${
                    lang === 'bn'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  বাংলা
                </button>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={bi('Switch Light/Dark Mode', 'লাইট/ডার্ক মোড পরিবর্তন করুন')}
                title={
                  theme === 'dark'
                    ? bi('Switch to Light Mode', 'লাইট মোডে যান')
                    : bi('Switch to Dark Mode', 'ডার্ক মোডে যান')
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 transition hover:border-blue-500 hover:text-white"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-600" />
                )}
              </button>
            </div>

            <div className="ml-1.5 flex items-center gap-2 border-l border-slate-800 pl-2.5">
              {user ? (
                <>
                  <NotificationBell />
                  <span className="hidden text-xs font-medium text-slate-300 xl:inline">
                    {user.name}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-red-500/50 hover:text-red-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{bi('Logout', 'লগআউট')}</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>{bi('Login', 'লগইন')}</span>
                  </Link>
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-indigo-500"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>{bi('Sign Up', 'সাইন আপ')}</span>
                  </Link>
                </>
              )}
            </div>
          </nav>

          {/* Mobile Controls (< md) */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
              aria-label="Toggle language"
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 text-xs font-bold text-slate-100 hover:border-blue-500"
            >
              <Languages className="h-3.5 w-3.5 text-blue-400" />
              <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-100 hover:border-blue-500"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
            </button>

            {user && <NotificationBell />}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-100 transition hover:border-blue-500 hover:text-white"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Right-Sliding Drawer */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-50 md:hidden ${
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* Backdrop Overlay */}
        <div
          onClick={closeMenu}
          className={`absolute inset-0 bg-slate-950/75 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Sliding Panel from Right */}
        <aside
          className={`absolute inset-y-0 right-0 flex w-full max-w-sm flex-col justify-between border-l border-slate-800 bg-slate-950 p-6 shadow-2xl transform transition-transform duration-300 ease-in-out ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div onClick={closeMenu}>
                <BrandLogo />
              </div>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close drawer"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-blue-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mobile Language & Theme Switcher */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/75 p-2.5">
              <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-md px-2.5 py-1 font-semibold ${
                    lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-300'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`rounded-md px-2.5 py-1 font-semibold ${
                    lang === 'bn' ? 'bg-blue-600 text-white' : 'text-slate-300'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    <span>{bi('Light', 'লাইট')}</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-indigo-600" />
                    <span>{bi('Dark', 'ডার্ক')}</span>
                  </>
                )}
              </button>
            </div>

            <nav className="flex flex-col space-y-1.5">
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === '/'
                    ? pathname === '/'
                    : !item.href.startsWith('/#') && pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold transition ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-200 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <Icon className="h-5 w-5 text-blue-400" />
                    <span>{bi(item.en, item.bn)}</span>
                  </Link>
                );
              })}

              {!user && (
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold transition ${
                    pathname === '/login'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-200 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  <LogIn className="h-5 w-5 text-blue-400" />
                  <span>{bi('Login', 'লগইন')}</span>
                </Link>
              )}
            </nav>
          </div>

          {/* Drawer Footer Actions */}
          <div className="space-y-3 border-t border-slate-800 pt-5">
            {user ? (
              <>
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 px-4 py-3 text-xs">
                  <span className="text-slate-400">{bi('Signed in as', 'সাইন ইন করা আছে')}</span>
                  <p className="mt-0.5 text-sm font-bold text-white">{user.name}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 py-3 text-sm font-semibold text-red-300 hover:bg-red-500/20"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{bi('Logout', 'লগআউট')}</span>
                </button>
              </>
            ) : (
              <Link
                href="/signup"
                onClick={closeMenu}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-600/30 transition hover:from-blue-500 hover:to-indigo-500"
              >
                <UserPlus className="h-5 w-5" />
                <span>{bi('Sign Up Now', 'এখনই সাইন আপ করুন')}</span>
              </Link>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
