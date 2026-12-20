'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  KeyRound,
  Languages,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Moon,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sun,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { PasswordInput } from '@/components/PasswordInput';
import {
  AuthUser,
  changePassword,
  clearStoredSession,
  fetchCurrentUser,
  getStoredToken,
  logoutAllDevices,
  setStoredSession,
  updateTwoFactorPreference,
  updateWalletSecurity,
} from '@/lib/api';

export default function UserSettingsPage() {
  const router = useRouter();
  const { lang, setLang, theme, toggleTheme, currency, setCurrency, formatMoney, bi } =
    usePreferences();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [saving2fa, setSaving2fa] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Wallet Security: 4-digit PIN + Daily Spending Limit
  const [pinAuthPassword, setPinAuthPassword] = useState('');
  const [transactionPinInput, setTransactionPinInput] = useState('');
  const [dailyLimitInput, setDailyLimitInput] = useState('0');
  const [savingWalletSec, setSavingWalletSec] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const token = getStoredToken();
    if (!token) {
      Promise.resolve().then(() => {
        if (!cancelled) setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    fetchCurrentUser()
      .then((res) => {
        if (!cancelled) {
          setUser(res.user);
          setDailyLimitInput(String(res.user.dailySpendingLimitBDT ?? 0));
        }
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleToggle2FA() {
    if (!user) return;
    setSaving2fa(true);
    setNotice(null);
    setError(null);
    const next = !(user.twoFactorEnabled !== false);
    try {
      const res = await updateTwoFactorPreference(next);
      setUser(res.user);
      const token = getStoredToken();
      if (token) setStoredSession(token, res.user);
      setNotice(
        next
          ? bi('2-Step Gmail OTP is now enabled for your logins.', 'আপনার লগইনে ২-স্টেপ জিমেইল OTP চালু হয়েছে।')
          : bi('2-Step Gmail OTP is now turned off for your account.', 'আপনার অ্যাকাউন্টের ২-স্টেপ জিমেইল OTP বন্ধ হয়েছে।')
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update security setting.');
    } finally {
      setSaving2fa(false);
    }
  }

  function handleLogout() {
    clearStoredSession();
    router.push('/login');
  }

  async function handleSaveWalletSecurity(e: React.FormEvent<HTMLFormElement>, removePin = false) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    if (!pinAuthPassword) {
      setError(bi('Enter your account password to confirm.', 'নিশ্চিত করতে অ্যাকাউন্টের পাসওয়ার্ড দিন।'));
      return;
    }
    if (!removePin && transactionPinInput.trim() && !/^\d{4}$/.test(transactionPinInput.trim())) {
      setError(bi('Transaction PIN must be exactly 4 digits.', 'ট্রানজেকশন পিন অবশ্যই ৪ সংখ্যার হতে হবে।'));
      return;
    }
    setSavingWalletSec(true);
    try {
      const res = await updateWalletSecurity({
        currentPassword: pinAuthPassword,
        ...(removePin
          ? { removePin: true }
          : transactionPinInput.trim()
            ? { transactionPin: transactionPinInput.trim() }
            : {}),
        dailySpendingLimitBDT: Math.max(0, Number(dailyLimitInput) || 0),
      });
      setUser(res.user);
      const token = getStoredToken();
      if (token) setStoredSession(token, res.user);
      setPinAuthPassword('');
      setTransactionPinInput('');
      setNotice(
        removePin
          ? bi('Wallet Transaction PIN removed.', 'ওয়ালেট ট্রানজেকশন পিন রিমুভ করা হয়েছে।')
          : bi(
              'Wallet PIN & Daily Spending Limit saved successfully!',
              'ওয়ালেট পিন ও দৈনিক খরচের সীমা সফলভাবে সেভ হয়েছে!'
            )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update wallet security.');
    } finally {
      setSavingWalletSec(false);
    }
  }

  async function handleLogoutAllDevices() {
    setLoggingOutAll(true);
    setError(null);
    try {
      await logoutAllDevices();
      clearStoredSession();
      router.push('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log out all devices.');
      setLoggingOutAll(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    if (newPassword.length < 6) {
      setError(
        bi(
          'New password must be at least 6 characters long.',
          'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
        )
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        bi(
          'New password and confirm password do not match.',
          'নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মেলেনি।'
        )
      );
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice(
        bi(
          'Your password has been updated successfully.',
          'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।'
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : bi('Failed to update password.', 'পাসওয়ার্ড পরিবর্তন করা যায়নি।')
      );
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center gap-2 text-sm text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
        <span>{bi('Loading account settings...', 'সেটিংস লোড হচ্ছে...')}</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8">
          <UserIcon className="mx-auto h-10 w-10 text-blue-400" />
          <h1 className="mt-3 text-xl font-bold text-white">
            {bi('Sign In to Access Profile Settings', 'প্রোফাইল সেটিংস দেখতে লগইন করুন')}
          </h1>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/login?next=/settings"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              {bi('Log In', 'লগইন')}
            </Link>
            <Link
              href="/signup?next=/settings"
              className="rounded-xl border border-slate-700 bg-slate-950 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-blue-500"
            >
              {bi('Sign Up', 'সাইন আপ')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
            <UserIcon className="h-3.5 w-3.5" />
            {bi('AM Boost Service · Profile & Settings', 'AM Boost Service · প্রোফাইল ও সেটিংস')}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-white">
            {bi('Account Settings', 'অ্যাকাউন্ট সেটিংস')}
          </h1>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-500"
        >
          <span>{bi('Back to Ad Manager', 'অ্যাড ম্যানেজারে ফিরুন')}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-300">
          {error}
        </div>
      )}

      {/* Profile Overview */}
      <section className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 sm:grid-cols-2">
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {bi('Profile Information', 'প্রোফাইলের তথ্য')}
          </span>
          <p className="text-xl font-bold text-white">{user.name}</p>
          <p className="flex items-center gap-2 text-xs text-slate-300">
            <Mail className="h-3.5 w-3.5 text-blue-400" />
            <span>{user.email}</span>
          </p>
          <p className="flex items-center gap-2 text-xs text-slate-300">
            <Phone className="h-3.5 w-3.5 text-emerald-400" />
            <span>{user.phone}</span>
          </p>
          <div className="pt-1">
            <span className="rounded-full border border-blue-500/40 bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-blue-300">
              {user.role}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase text-emerald-300">
              <Wallet className="h-4 w-4" />
              {bi('Wallet Balance', 'ওয়ালেট ব্যালেন্স')}
            </span>
            <span className="text-2xl font-extrabold text-white">
              {formatMoney(user.walletBalanceBDT ?? 0)}
            </span>
          </div>
          <Link
            href="/dashboard?view=topup"
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <span>{bi('Open Top Up & Wallet History', 'টপআপ ও ওয়ালেট হিস্ট্রি খুলুন')}</span>
          </Link>
        </div>
      </section>

      {/* Change Password */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-blue-400" />
            <h2 className="text-base font-bold text-white">
              {bi('Change Account Password', 'অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তন করুন')}
            </h2>
          </div>
          <Link href="/login?forgot=1" className="text-xs font-semibold text-blue-400 hover:underline">
            {bi('Forgot current password? Reset via Gmail OTP', 'বর্তমান পাসওয়ার্ড ভুলে গেছেন? রিসেট করুন')}
          </Link>
        </div>

        <form onSubmit={handleChangePassword} className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="currentPassword" className="mb-1 block text-xs font-medium text-slate-300">
              {bi('Current Password', 'বর্তমান পাসওয়ার্ড')}
            </label>
            <PasswordInput
              id="currentPassword"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={setCurrentPassword}
            />
          </div>
          <div>
            <label htmlFor="newPassword" className="mb-1 block text-xs font-medium text-slate-300">
              {bi('New Password (min 6)', 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}
            </label>
            <PasswordInput
              id="newPassword"
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={setNewPassword}
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="mb-1 block text-xs font-medium text-slate-300">
              {bi('Confirm New Password', 'নতুন পাসওয়ার্ড নিশ্চিত করুন')}
            </label>
            <PasswordInput
              id="confirmPassword"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={setConfirmPassword}
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {savingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{bi('Update Password', 'পাসওয়ার্ড আপডেট করুন')}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Preferences & Security */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <h2 className="text-base font-bold text-white">
          {bi('Security, Language & Display Settings', 'সিকিউরিটি, ভাষা এবং থিম সেটিংস')}
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 text-blue-400" />
            <div>
              <p className="text-sm font-bold text-white">
                {bi('2-Step Gmail OTP Verification', '২-স্টেপ জিমেইল OTP নিরাপত্তা')}
              </p>
              <p className="text-xs text-slate-400">
                {bi(
                  'Receive a 6-digit verification OTP on your Gmail every time you sign in.',
                  'প্রতিবার লগইন করার সময় আপনার জিমেইলে ৬ সংখ্যার OTP কোড যাবে।'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving2fa}
            onClick={() => void handleToggle2FA()}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
              user.twoFactorEnabled !== false
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'border border-slate-700 bg-slate-800 text-slate-200 hover:border-blue-500'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>
              {user.twoFactorEnabled !== false
                ? bi('Enabled (Turn Off)', 'চালু আছে (বন্ধ করুন)')
                : bi('Disabled (Turn On)', 'বন্ধ আছে (চালু করুন)')}
            </span>
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center gap-2.5">
              <Languages className="h-5 w-5 text-blue-400" />
              <span className="text-sm font-semibold text-white">
                {bi('Website Language', 'ওয়েবসাইটের ভাষা')}
              </span>
            </div>
            <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-md px-3 py-1 font-bold ${
                  lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-300'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`rounded-md px-3 py-1 font-bold ${
                  lang === 'bn' ? 'bg-blue-600 text-white' : 'text-slate-300'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex items-center gap-2.5">
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-amber-400" />
              ) : (
                <Moon className="h-5 w-5 text-indigo-500" />
              )}
              <span className="text-sm font-semibold text-white">
                {bi('Theme Mode', 'থিম মোড')}
              </span>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-slate-200 hover:border-blue-500"
            >
              {theme === 'dark' ? bi('Dark Mode', 'ডার্ক মোড') : bi('Light Mode', 'লাইট মোড')}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-5 w-5 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-white">
                {bi('Display Currency', 'মূল্য প্রদর্শনের মুদ্রা')}
              </p>
              <p className="text-xs text-slate-400">
                {bi('Switch prices between BDT (৳) and USD ($).', 'সব সার্ভিসের দাম টাকা (৳) অথবা ডলার ($)-এ দেখুন।')}
              </p>
            </div>
          </div>
          <div className="flex rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCurrency('BDT')}
              className={`rounded-md px-3 py-1 font-bold ${
                currency === 'BDT' ? 'bg-emerald-600 text-white' : 'text-slate-300'
              }`}
            >
              ৳ BDT
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`rounded-md px-3 py-1 font-bold ${
                currency === 'USD' ? 'bg-emerald-600 text-white' : 'text-slate-300'
              }`}
            >
              $ USD
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-2.5 text-sm font-bold text-red-300 hover:bg-red-500/20"
          >
            <LogOut className="h-4 w-4" />
            <span>{bi('Sign Out / Log Out', 'সাইন আউট / লগআউট করুন')}</span>
          </button>

          <button
            type="button"
            disabled={loggingOutAll}
            onClick={() => void handleLogoutAllDevices()}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-2.5 text-sm font-bold text-amber-300 hover:bg-amber-500/20 disabled:opacity-60"
          >
            {loggingOutAll ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldAlert className="h-4 w-4" />
            )}
            <span>{bi('Log Out From All Devices', 'সব ডিভাইস থেকে লগআউট করুন')}</span>
          </button>
        </div>
      </section>

      {/* Wallet Transaction PIN & Daily Spending Limit */}
      <section className="space-y-4 rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <span>
                {bi(
                  'Wallet Transaction PIN & Daily Spending Limit',
                  'ওয়ালেট ট্রানজেকশন পিন ও দৈনিক খরচের সীমা'
                )}
              </span>
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {bi(
                'Protect your wallet balance with a 4-digit checkout PIN and an optional daily BDT spending cap.',
                'বড় ব্যালেন্সের নিরাপত্তার জন্য ৪ সংখ্যার ওয়ালেট পিন এবং দৈনিক সর্বোচ্চ খরচের সীমা (BDT) সেট করুন।'
              )}
            </p>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
              user.hasTransactionPin
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-950 text-slate-400'
            }`}
          >
            {user.hasTransactionPin
              ? bi('4-Digit PIN Active', '৪-ডিজিট পিন চালু আছে')
              : bi('No PIN Set', 'পিন সেট করা নেই')}
          </span>
        </div>

        <form onSubmit={(e) => void handleSaveWalletSecurity(e, false)} className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="txPinInput" className="mb-1 block text-xs font-medium text-slate-300">
              {bi('New 4-Digit Wallet PIN (Optional)', 'নতুন ৪-ডিজিট ওয়ালেট পিন')}
            </label>
            <input
              id="txPinInput"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={transactionPinInput}
              onChange={(e) => setTransactionPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder={user.hasTransactionPin ? '•••• (leave blank to keep)' : 'e.g. 4829'}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm tracking-widest text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="dailyLimitInput" className="mb-1 block text-xs font-medium text-slate-300">
              {bi('Daily Wallet Limit BDT (0 = Unlimited)', 'দৈনিক সর্বোচ্চ খরচ টাকা (0 = সীমাহীন)')}
            </label>
            <input
              id="dailyLimitInput"
              type="number"
              min={0}
              value={dailyLimitInput}
              onChange={(e) => setDailyLimitInput(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="pinAuthPass" className="mb-1 block text-xs font-medium text-slate-300">
              {bi('Confirm Account Password *', 'অ্যাকাউন্ট পাসওয়ার্ড দিন *')}
            </label>
            <PasswordInput
              id="pinAuthPass"
              required
              autoComplete="current-password"
              value={pinAuthPassword}
              onChange={setPinAuthPassword}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
            <button
              type="submit"
              disabled={savingWalletSec}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {savingWalletSec && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{bi('Save Wallet Security', 'ওয়ালেট সিকিউরিটি সেভ করুন')}</span>
            </button>
            {user.hasTransactionPin && (
              <button
                type="button"
                disabled={savingWalletSec}
                onClick={(e) =>
                  void handleSaveWalletSecurity(
                    e as unknown as React.FormEvent<HTMLFormElement>,
                    true
                  )
                }
                className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-300 hover:bg-red-500/20 disabled:opacity-60"
              >
                {bi('Disable PIN', 'পিন বন্ধ করুন')}
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Recent Login History */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex items-center gap-2">
          <Laptop className="h-5 w-5 text-blue-400" />
          <h2 className="text-base font-bold text-white">
            {bi('Recent Login History & Active Sessions', 'সাম্প্রতিক লগইন হিস্ট্রি ও ডিভাইস')}
          </h2>
        </div>

        {!user.loginHistory || user.loginHistory.length === 0 ? (
          <p className="text-xs text-slate-400">
            {bi(
              'No recent sign-in logs recorded yet. Future logins will appear here automatically.',
              'এখনো কোনো লগইন হিস্ট্রি রেকর্ড হয়নি। পরবর্তী লগইনগুলো এখানে দেখা যাবে।'
            )}
          </p>
        ) : (
          <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/75">
            {user.loginHistory.map((entry, idx) => (
              <div
                key={`${entry.loggedInAt}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-white">{entry.method || 'Login'}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                      IP: {entry.ip || 'Unknown'}
                    </span>
                    {idx === 0 && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        {bi('Latest', 'সর্বশেষ')}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-slate-400">{entry.userAgent}</p>
                </div>
                <span className="flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" />
                  {new Date(entry.loggedInAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
