'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  KeyRound,
  Languages,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Moon,
  Phone,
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
  setStoredSession,
  updateTwoFactorPreference,
} from '@/lib/api';

export default function UserSettingsPage() {
  const router = useRouter();
  const { lang, setLang, theme, toggleTheme, bi } = usePreferences();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [saving2fa, setSaving2fa] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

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
        if (!cancelled) setUser(res.user);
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
              ৳{(user.walletBalanceBDT ?? 0).toLocaleString()}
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

        <div className="border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-2.5 text-sm font-bold text-red-300 hover:bg-red-500/20"
          >
            <LogOut className="h-4 w-4" />
            <span>{bi('Sign Out / Log Out', 'সাইন আউট / লগআউট করুন')}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
