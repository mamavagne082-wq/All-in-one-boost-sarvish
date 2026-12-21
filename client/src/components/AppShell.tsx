'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ReactNode, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ClipboardList,
  Globe,
  Headphones,
  HelpCircle,
  Home,
  Languages,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  Moon,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Tag,
  User as UserIcon,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import {
  AgencySettings,
  AuthUser,
  clearStoredSession,
  fetchSettings,
  getStoredUser,
} from '@/lib/api';
import { usePreferences } from './AppPreferencesProvider';
import { BrandLogo } from './BrandLogo';
import { NotificationBell } from './NotificationBell';

function TwoLineMenuIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 9h16" />
      <path d="M4 15h16" />
    </svg>
  );
}

const PUBLIC_NAV_LINKS = [
  { href: '/', en: 'Home', bn: 'হোম', icon: Home },
  { href: '/#services', en: 'Services', bn: 'সার্ভিস', icon: Layers },
  { href: '/pricing', en: 'Rate Chart', bn: 'রেট চার্ট', icon: Tag },
  { href: '/dashboard', en: 'Ad Manager', bn: 'অ্যাড ম্যানেজার', icon: LayoutDashboard },
  { href: '/faq', en: 'FAQ & Guide', bn: 'গাইড ও FAQ', icon: HelpCircle },
  { href: '/help', en: '24/7 Help Service', bn: '২৪/৭ হেল্প সার্ভিস', icon: Headphones },
];

const SIDEBAR_LINKS = [
  { href: '/', en: 'Home', bn: 'হোম', icon: Home },
  { href: '/#services', en: 'Agency Services', bn: 'আমাদের সার্ভিসসমূহ', icon: Layers },
  { href: '/pricing', en: 'Rate Chart', bn: 'রেট চার্ট', icon: Tag },
  { href: '/dashboard', en: 'Ad Manager & Create', bn: 'অ্যাড ম্যানেজার', icon: LayoutDashboard },
  {
    href: '/dashboard?view=orders',
    en: 'Orders & Status',
    bn: 'অর্ডার (স্ট্যাটাস)',
    icon: ClipboardList,
  },
  {
    href: '/dashboard?view=topup',
    en: 'Top Up & Wallet',
    bn: 'টপআপ ও ওয়ালেট',
    icon: Wallet,
  },
  {
    href: '/dashboard?view=chat',
    en: 'Live Admin Chat',
    bn: 'অ্যাডমিন লাইভ চ্যাট',
    icon: MessageSquare,
  },
  { href: '/faq', en: 'FAQ & Guidelines', bn: 'গাইডলাইন ও FAQ', icon: HelpCircle },
  { href: '/help', en: '24/7 Help Service', bn: '২৪/৭ হেল্প সার্ভিস', icon: Headphones },
  { href: '/settings', en: 'Profile & Settings', bn: 'প্রোফাইল ও সেটিংস', icon: Settings },
];

const ADMIN_SIDEBAR_LINKS = [
  { href: '/admin?tab=orders', en: 'Orders & Requests', bn: 'অর্ডার ও রিকোয়েস্ট', icon: ClipboardList },
  {
    href: '/admin?tab=services',
    en: 'Services & Pricing Catalog',
    bn: 'সার্ভিস ও দাম কন্ট্রোল',
    icon: Layers,
  },
  { href: '/admin?tab=wallet', en: 'Wallet Approvals', bn: 'ওয়ালেট ও টাকা অ্যাপ্রুভ', icon: Wallet },
  { href: '/admin?tab=users', en: 'Users & Balance Control', bn: 'ইউজার ও ব্যালেন্স কন্ট্রোল', icon: Users },
  {
    href: '/admin?tab=settings',
    en: 'Rates, Numbers & Notice',
    bn: 'দাম, নম্বর ও নোটিশ কন্ট্রোল',
    icon: Settings,
  },
  { href: '/admin?tab=promos', en: 'Promo Codes', bn: 'প্রোমো কোড', icon: Tag },
  { href: '/admin?tab=blacklist', en: 'Compliance Filter', bn: 'কমপ্লায়েন্স ফিল্টার', icon: ShieldAlert },
  { href: '/admin?tab=inbox', en: 'Client Chat Inbox', bn: 'ক্লায়েন্ট চ্যাট ইনবক্স', icon: MessageSquare },
  { href: '/settings', en: 'Admin Account & OTP', bn: 'অ্যাডমিন অ্যাকাউন্ট', icon: ShieldCheck },
  { href: '/', en: 'Public Website', bn: 'পাবলিক ওয়েবসাইট দেখুন', icon: Globe },
];

function checkNavItemActive(
  href: string,
  pathname: string,
  searchParams: URLSearchParams | null
): boolean {
  if (href === '/') return pathname === '/';
  if (href.includes('#')) return false;
  const [rawPath, rawQuery] = href.split('?');
  if (pathname !== rawPath) return false;
  if (!rawQuery) {
    if (rawPath === '/dashboard') {
      const view = searchParams?.get('view');
      return view !== 'orders' && view !== 'topup' && view !== 'chat';
    }
    if (rawPath === '/admin') {
      return !searchParams?.get('tab');
    }
    return true;
  }
  const targetParams = new URLSearchParams(rawQuery);
  for (const [k, v] of targetParams.entries()) {
    if (searchParams?.get(k) !== v) return false;
  }
  return true;
}

function SidebarNavItems({
  items,
  pathname,
  variant,
  onNavigate,
}: {
  items: typeof SIDEBAR_LINKS;
  pathname: string;
  variant: 'desktop' | 'mobile';
  onNavigate?: () => void;
}) {
  const searchParams = useSearchParams();
  const { bi } = usePreferences();

  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = checkNavItemActive(item.href, pathname, searchParams);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={
              variant === 'desktop'
                ? `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`
                : `flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-200 hover:bg-slate-900 hover:text-white'
                  }`
            }
          >
            <Icon className={variant === 'desktop' ? 'h-4 w-4 shrink-0' : 'h-5 w-5 text-blue-400'} />
            <span>{bi(item.en, item.bn)}</span>
          </Link>
        );
      })}
    </>
  );
}

export function AppShell({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, theme, toggleTheme, currency, setCurrency, bi } = usePreferences();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [maintenance, setMaintenance] = useState<AgencySettings['maintenanceMode'] | null>(null);
  const [contactLinks, setContactLinks] = useState<{ telegram?: string; whatsapp?: string }>({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    const syncUser = () => setUser(getStoredUser());
    const syncSiteConfig = () => {
      fetchSettings()
        .then((res) => {
          setMaintenance(res.settings?.maintenanceMode ?? null);
          setContactLinks(res.settings?.contactLinks ?? {});
        })
        .catch(() => {});
    };
    const timer = window.setTimeout(() => {
      syncUser();
      syncSiteConfig();
    }, 0);
    window.addEventListener('am-auth-change', syncUser);
    window.addEventListener('storage', syncUser);
    window.addEventListener('am-settings-updated', syncSiteConfig);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('am-auth-change', syncUser);
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('am-settings-updated', syncSiteConfig);
    };
  }, []);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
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
    setProfileOpen(false);
    setMobileOpen(false);
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-full items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-6 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5 md:flex-initial">
            {/* Desktop 2-Line / Cross Menu Toggle (PC) */}
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Hide Sidebar Menu' : 'Open Sidebar Menu'}
              title={
                sidebarOpen ? bi('Hide Menu', 'মেনু হাইড করুন') : bi('Open Menu', 'মেনু খুলুন')
              }
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-200 transition hover:border-blue-500 hover:text-white md:inline-flex"
            >
              {sidebarOpen ? (
                <X className="h-4 w-4 text-slate-100" />
              ) : (
                <TwoLineMenuIcon className="h-4 w-4 text-slate-100" />
              )}
            </button>

            {/* Mobile 2-Line / Cross Menu Toggle (Left, matching Gemini mobile style) */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-100 transition hover:border-blue-500 hover:text-white md:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4 text-slate-100" />
              ) : (
                <TwoLineMenuIcon className="h-4 w-4 text-slate-100" />
              )}
            </button>

            <BrandLogo />
          </div>

          {/* Top Navigation Links (Visible when logged out, or compact quick bar on desktop) */}
          <div className="hidden shrink-0 items-center gap-1.5 md:flex">
            {!user &&
              PUBLIC_NAV_LINKS.map((item) => {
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

            {/* Language, Currency & Theme Controls */}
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
                    lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`rounded-md px-2 py-1 font-semibold transition ${
                    lang === 'bn' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  বাংলা
                </button>
              </div>

              <div
                role="group"
                aria-label="Currency switcher"
                className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setCurrency('BDT')}
                  className={`rounded-md px-2 py-1 font-bold transition ${
                    currency === 'BDT'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  ৳ BDT
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`rounded-md px-2 py-1 font-bold transition ${
                    currency === 'USD'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  $ USD
                </button>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={bi('Switch Light/Dark Mode', 'লাইট/ডার্ক মোড পরিবর্তন করুন')}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 transition hover:border-blue-500 hover:text-white"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-600" />
                )}
              </button>
            </div>

            {/* Right Session Controls */}
            <div className="ml-1.5 flex items-center gap-2 border-l border-slate-800 pl-2.5">
              {user ? (
                <>
                  <NotificationBell />
                  <div ref={profileRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setProfileOpen((v) => !v)}
                      aria-expanded={profileOpen}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-blue-500"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-bold text-white">
                        {user.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="max-w-[130px] truncate">{user.name}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                          profileOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {profileOpen && (
                      <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
                        <div className="border-b border-slate-800 px-4 py-3">
                          <p className="truncate text-sm font-bold text-white">{user.name}</p>
                          <p className="truncate text-[11px] text-slate-400">{user.email}</p>
                        </div>

                        <div className="p-1.5 text-xs">
                          {user.role === 'admin' ? (
                            <>
                              <Link
                                href="/admin"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <ShieldCheck className="h-4 w-4 text-blue-400" />
                                <span>{bi('Admin Control Center', 'অ্যাডমিন কন্ট্রোল সেন্টার')}</span>
                              </Link>

                              <Link
                                href="/admin?tab=wallet"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <Wallet className="h-4 w-4 text-emerald-400" />
                                <span>{bi('Wallet & Payment Approvals', 'ওয়ালেট ও টাকা অ্যাপ্রুভ')}</span>
                              </Link>

                              <Link
                                href="/admin?tab=users"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <Users className="h-4 w-4 text-cyan-400" />
                                <span>{bi('Manage Users & Balances', 'ইউজার ও ব্যালেন্স কন্ট্রোল')}</span>
                              </Link>

                              <Link
                                href="/admin?tab=settings"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <Settings className="h-4 w-4 text-amber-400" />
                                <span>{bi('Rates, Numbers & Notice', 'দাম, নম্বর ও নোটিশ')}</span>
                              </Link>
                            </>
                          ) : (
                            <>
                              <Link
                                href="/dashboard"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <LayoutDashboard className="h-4 w-4 text-blue-400" />
                                <span>{bi('Ad Manager & Create', 'অ্যাড ম্যানেজার')}</span>
                              </Link>

                              <Link
                                href="/dashboard?view=orders"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <ClipboardList className="h-4 w-4 text-cyan-400" />
                                <span>{bi('My Orders & Status', 'আমার অর্ডার ও স্ট্যাটাস')}</span>
                              </Link>

                              <Link
                                href="/dashboard?view=topup"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <Wallet className="h-4 w-4 text-emerald-400" />
                                <span>{bi('Top Up & Wallet History', 'টপআপ ও ওয়ালেট হিস্ট্রি')}</span>
                              </Link>

                              <Link
                                href="/settings"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <Settings className="h-4 w-4 text-cyan-400" />
                                <span>{bi('Profile & Settings', 'প্রোফাইল ও সেটিংস')}</span>
                              </Link>

                              <Link
                                href="/help"
                                onClick={() => setProfileOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
                              >
                                <Headphones className="h-4 w-4 text-emerald-400" />
                                <span>{bi('24/7 Help Service', '২৪/৭ হেল্প সার্ভিস')}</span>
                              </Link>
                            </>
                          )}

                          <div className="my-1 border-t border-slate-800" />

                          <button
                            type="button"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 font-semibold text-red-300 hover:bg-red-500/15"
                          >
                            <LogOut className="h-4 w-4" />
                            <span>{bi('Log Out / Sign Out', 'লগআউট করুন')}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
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
          </div>

          {/* Mobile Controls (< md) */}
          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
              aria-label="Toggle language"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 text-[11px] font-bold text-slate-100 hover:border-blue-500"
            >
              <Languages className="h-3 w-3 shrink-0 text-blue-400" />
              <span>{lang === 'en' ? 'বাং' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-100 hover:border-blue-500"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-indigo-600" />
              )}
            </button>

            {user ? (
              <>
                <NotificationBell />
                <Link
                  href="/settings"
                  aria-label="Profile Settings"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white"
                >
                  {user.name.trim().charAt(0).toUpperCase()}
                </Link>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-2.5 text-[11px] font-bold text-white"
              >
                <LogIn className="h-3 w-3 shrink-0" />
                <span>{bi('Login', 'লগইন')}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Body with Collapsible Left Sidebar (PC) */}
      <div className="flex flex-1">
        {sidebarOpen && (
          <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-800 bg-slate-950/90 p-4 md:flex">
            <div className="sticky top-20 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {user?.role === 'admin'
                    ? bi('Admin Control Menu', 'অ্যাডমিন কন্ট্রোল মেনু')
                    : bi('Navigation Menu', 'মেনুবার')}
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close Sidebar Menu"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-blue-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {user && (
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/75 p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white">
                    <UserIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">{user.name}</p>
                    <p className="truncate text-[10px] text-slate-400">
                      {user.role === 'admin'
                        ? bi('Agency Admin', 'এজেন্সি অ্যাডমিন')
                        : bi('Client Account', 'ক্লায়েন্ট অ্যাকাউন্ট')}
                    </p>
                  </div>
                </div>
              )}

              <nav className="flex flex-col space-y-1">
                <Suspense fallback={null}>
                  <SidebarNavItems
                    items={
                      user
                        ? user.role === 'admin'
                          ? ADMIN_SIDEBAR_LINKS
                          : SIDEBAR_LINKS
                        : PUBLIC_NAV_LINKS
                    }
                    pathname={pathname}
                    variant="desktop"
                  />
                </Suspense>
              </nav>

              <div className="border-t border-slate-800 pt-3">
                {user ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/15"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span>{bi('Log Out', 'লগআউট')}</span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <Link
                      href="/login"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>{bi('Login', 'লগইন')}</span>
                    </Link>
                    <Link
                      href="/signup"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2 text-xs font-bold text-white hover:bg-blue-500"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>{bi('Sign Up', 'সাইন আপ')}</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1">
            {maintenance?.enabled &&
            user?.role !== 'admin' &&
            pathname !== '/admin' &&
            pathname !== '/login' ? (
              <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
                <div className="w-full rounded-3xl border border-amber-500/40 bg-slate-900/90 p-8 shadow-2xl">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
                    <Wrench className="h-7 w-7" />
                  </div>
                  <h1 className="mt-4 text-2xl font-extrabold text-white">
                    {bi(
                      'Scheduled Maintenance Underway',
                      'আমরা আপডেটের কাজ করছি'
                    )}
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {bi(
                      maintenance.messageEn ||
                        'We are currently upgrading AM Boost Service. Please check back shortly.',
                      maintenance.messageBn ||
                        'আমরা ওয়েবসাইটের আপডেটের কাজ করছি, কিছুক্ষণ পর আবার আসুন।'
                    )}
                  </p>
                  {maintenance.estimatedReturn && (
                    <p className="mt-3 inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
                      {bi('Estimated Return:', 'সম্ভাব্য সময়:')}{' '}
                      {maintenance.estimatedReturn}
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs">
                    {contactLinks.whatsapp && (
                      <a
                        href={contactLinks.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500"
                      >
                        WhatsApp Support
                      </a>
                    )}
                    {contactLinks.telegram && (
                      <a
                        href={contactLinks.telegram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-2 font-bold text-sky-300 hover:bg-sky-500/20"
                      >
                        Telegram Support
                      </a>
                    )}
                    <Link
                      href="/login"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 font-semibold text-slate-300 hover:text-white"
                    >
                      {bi('Admin Access', 'অ্যাডমিন লগইন')}
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              children
            )}
          </main>
          {footer}
        </div>
      </div>

      {/* Mobile Full-Height Left-Sliding Drawer (Matches 2-Line <-> Cross Button) */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-50 md:hidden ${
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          onClick={closeMobile}
          className={`absolute inset-0 bg-slate-950/75 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <aside
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col justify-between border-r border-slate-800 bg-slate-950 p-5 shadow-2xl transform transition-transform duration-300 ease-in-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="space-y-5 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div onClick={closeMobile}>
                <BrandLogo />
              </div>
              <button
                type="button"
                onClick={closeMobile}
                aria-label="Close drawer"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-blue-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-col space-y-1.5">
              <Suspense fallback={null}>
                <SidebarNavItems
                  items={
                    user
                      ? user.role === 'admin'
                        ? ADMIN_SIDEBAR_LINKS
                        : SIDEBAR_LINKS
                      : PUBLIC_NAV_LINKS
                  }
                  pathname={pathname}
                  variant="mobile"
                  onNavigate={closeMobile}
                />
              </Suspense>

              {!user && (
                <Link
                  href="/login"
                  onClick={closeMobile}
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

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-300">
                {bi('Currency', 'কারেন্সি')}
              </span>
              <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5">
                <button
                  type="button"
                  onClick={() => setCurrency('BDT')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                    currency === 'BDT'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  ৳ BDT
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                    currency === 'USD'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  $ USD
                </button>
              </div>
            </div>

            {user ? (
              <>
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 px-4 py-3 text-xs">
                  <span className="text-slate-400">{bi('Profile', 'প্রোফাইল')}</span>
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
                onClick={closeMobile}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-600/30 transition hover:from-blue-500 hover:to-indigo-500"
              >
                <UserPlus className="h-5 w-5" />
                <span>{bi('Sign Up Now', 'এখনই সাইন আপ করুন')}</span>
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
