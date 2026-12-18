'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import { Loader2, LogOut, Mail, Phone, ShieldCheck, User, UserPlus } from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { BrandLogo } from '@/components/BrandLogo';
import { OtpChallengeBox } from '@/components/OtpChallengeBox';
import { PasswordInput } from '@/components/PasswordInput';
import {
  AuthUser,
  OtpChallengeResponse,
  clearStoredSession,
  getStoredUser,
  requestSignupOtp,
  resendSignupOtp,
  setStoredSession,
  verifySignupOtp,
} from '@/lib/api';

function resolveSafeNextPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

function SignupFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = resolveSafeNextPath(searchParams.get('next'));
  const { bi } = usePreferences();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resentNotice, setResentNotice] = useState<string | null>(null);
  const [activeUser, setActiveUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const sync = () => {
      setActiveUser(getStoredUser());
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener('am-auth-change', sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('am-auth-change', sync);
    };
  }, []);

  const [challenge, setChallenge] = useState<OtpChallengeResponse | null>(null);
  const [otp, setOtp] = useState('');

  async function handleRequestOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setResentNotice(null);

    if (name.trim().length < 2) {
      setError(bi('Full name must be at least 2 characters.', 'পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে।'));
      return;
    }
    if (phone.trim().length < 6) {
      setError(bi('Please enter a valid phone number.', 'সঠিক ফোন নম্বর দিন।'));
      return;
    }
    if (password.length < 6) {
      setError(bi('Password must be at least 6 characters.', 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'));
      return;
    }

    setLoading(true);
    try {
      const res = await requestSignupOtp({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
      });
      setChallenge(res);
      setOtp('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : bi('Failed to send OTP.', 'OTP পাঠানো ব্যর্থ হয়েছে।')
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!challenge) return;
    setError(null);
    setLoading(true);
    try {
      const res = await verifySignupOtp({
        otpSessionId: challenge.otpSessionId,
        otp: otp.trim(),
      });
      setStoredSession(res.token, res.user);
      router.push(nextPath || '/dashboard');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : bi('OTP verification failed.', 'OTP ভেরিফিকেশন ব্যর্থ হয়েছে।')
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!challenge) return;
    setError(null);
    setResentNotice(null);
    try {
      const res = await resendSignupOtp(challenge.otpSessionId);
      setChallenge(res);
      setOtp('');
      setResentNotice(
        bi(
          `A fresh 6-digit OTP was sent to ${res.maskedEmail}.`,
          `${res.maskedEmail} জিমেইলে নতুন ৬ সংখ্যার OTP পাঠানো হয়েছে।`
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : bi('Could not resend OTP.', 'পুনরায় OTP পাঠানো যায়নি।')
      );
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo />
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {bi('Gmail 2-Step Verification Protected', 'জিমেইল ২-স্টেপ ভেরিফিকেশন সুরক্ষিত')}
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-white">
            {challenge
              ? bi('Verify Your Gmail OTP', 'আপনার জিমেইল OTP ভেরিফাই করুন')
              : bi('Create Your Client Account', 'আপনার ক্লায়েন্ট অ্যাকাউন্ট খুলুন')}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {challenge
              ? bi(
                  'Enter the 6-digit verification code sent from our Gmail to activate your account.',
                  'অ্যাকাউন্ট সক্রিয় করতে আমাদের জিমেইল থেকে পাঠানো ৬ সংখ্যার কোডটি লিখুন।'
                )
              : bi(
                  'Enter your phone number & Gmail. We will send a 6-digit OTP to verify before signup completes.',
                  'ফোন নম্বর ও জিমেইল দিন — সাইন আপ সম্পন্ন হওয়ার আগে ভেরিফিকেশনের জন্য OTP যাবে।'
                )}
          </p>
        </div>

        {activeUser && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <span>
              {bi('Currently signed in as', 'বর্তমানে লগইন করা আছে:')}{' '}
              <strong>{activeUser.name}</strong> ({activeUser.role}).{' '}
              {bi('Completing signup will switch session.', 'নতুন অ্যাকাউন্ট ভেরিফাই করলে সেশন পরিবর্তন হবে।')}
            </span>
            <button
              type="button"
              onClick={() => clearStoredSession()}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/30"
            >
              <LogOut className="h-3 w-3" />
              <span>{bi('Logout first', 'লগআউট করুন')}</span>
            </button>
          </div>
        )}

        {challenge ? (
          <OtpChallengeBox
            key={challenge.otpSessionId}
            challenge={challenge}
            otp={otp}
            onOtpChange={setOtp}
            onVerify={handleVerifyOtp}
            onResend={handleResend}
            onBack={() => {
              setChallenge(null);
              setError(null);
              setResentNotice(null);
              setOtp('');
            }}
            verifying={loading}
            error={error}
            notice={resentNotice}
            submitLabel={bi(
              'Verify OTP & Complete Sign Up',
              'OTP ভেরিফাই করে সাইন আপ সম্পন্ন করুন'
            )}
            backLabel={bi('Edit Details', 'তথ্য পরিবর্তন করুন')}
          />
        ) : (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label htmlFor="name" className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Full Name', 'পূর্ণ নাম')}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={bi('e.g. Tariqul Islam', 'যেমন: তারিকুল ইসলাম')}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="phone" className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Phone Number', 'ফোন নম্বর')}
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +8801712345678"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Gmail Address (OTP will be sent here)', 'জিমেইল ঠিকানা (এখানে OTP যাবে)')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Password (min 6 characters)', 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}
              </label>
              <PasswordInput
                id="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={setPassword}
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-semibold text-white transition hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              <span>{bi('Send Gmail Verification OTP', 'জিমেইলে OTP পাঠান')}</span>
            </button>
          </form>
        )}

        <div className="mt-5 space-y-2 text-center text-xs text-slate-400">
          <p>
            {bi('Already registered?', 'আগে থেকেই অ্যাকাউন্ট আছে?')}{' '}
            <Link
              href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
              className="font-semibold text-blue-400 hover:underline"
            >
              {bi('Log in here', 'এখানে লগইন করুন')}
            </Link>
          </p>
          <p>
            <Link href="/login?forgot=1" className="font-semibold text-slate-300 hover:text-blue-400 hover:underline">
              {bi('Forgot password? Reset with Gmail OTP', 'পাসওয়ার্ড ভুলে গেছেন? জিমেইল OTP দিয়ে রিসেট করুন')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
        </div>
      }
    >
      <SignupFormContent />
    </Suspense>
  );
}
