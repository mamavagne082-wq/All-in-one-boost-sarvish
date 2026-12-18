'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Loader2, LogIn, LogOut, Mail, ShieldCheck } from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { BrandLogo } from '@/components/BrandLogo';
import { OtpChallengeBox } from '@/components/OtpChallengeBox';
import { PasswordInput } from '@/components/PasswordInput';
import {
  AuthUser,
  OtpChallengeResponse,
  clearStoredSession,
  getStoredUser,
  loginUser,
  requestForgotPasswordOtp,
  resendForgotPasswordOtp,
  resendLoginOtp,
  setStoredSession,
  verifyForgotPasswordReset,
  verifyLoginOtp,
} from '@/lib/api';

function resolveSafeNextPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = resolveSafeNextPath(searchParams.get('next'));
  const forgotParam = searchParams.get('forgot') === '1';
  const { bi } = usePreferences();

  const [mode, setMode] = useState<'login' | 'forgot'>(forgotParam ? 'forgot' : 'login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resentNotice, setResentNotice] = useState<string | null>(null);
  const [activeUser, setActiveUser] = useState<AuthUser | null>(null);

  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetChallenge, setResetChallenge] = useState<OtpChallengeResponse | null>(null);
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetResendCooldown, setResetResendCooldown] = useState(0);
  const [resetResending, setResetResending] = useState(false);

  useEffect(() => {
    if (resetResendCooldown <= 0) return;
    const t = window.setInterval(() => {
      setResetResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [resetResendCooldown]);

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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setResentNotice(null);
    setLoading(true);
    try {
      const res = await loginUser({
        identifier: identifier.trim(),
        password,
      });

      if (res.requiresOtp) {
        setChallenge(res);
        setOtp('');
        return;
      }

      if (res.token && res.user) {
        setStoredSession(res.token, res.user);
        router.push(res.user.role === 'admin' ? '/admin' : nextPath || '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : bi('Login failed.', 'লগইন ব্যর্থ হয়েছে।'));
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
      const res = await verifyLoginOtp({
        otpSessionId: challenge.otpSessionId,
        otp: otp.trim(),
      });
      setStoredSession(res.token, res.user);
      router.push(res.user.role === 'admin' ? '/admin' : nextPath || '/dashboard');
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

  async function handleResendOtp() {
    if (!challenge) return;
    setError(null);
    setResentNotice(null);
    try {
      const res = await resendLoginOtp(challenge.otpSessionId);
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
        err instanceof Error ? err.message : bi('Could not resend OTP.', 'আবার OTP পাঠানো যায়নি।')
      );
    }
  }

  async function handleRequestResetOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setResentNotice(null);
    setLoading(true);
    try {
      const res = await requestForgotPasswordOtp({ identifier: resetIdentifier.trim() });
      setResetChallenge(res);
      setResetOtp('');
      setResetResendCooldown(25);
      setResentNotice(
        bi(
          `A 6-digit password reset OTP was sent to ${res.maskedEmail}.`,
          `${res.maskedEmail} জিমেইলে ৬ সংখ্যার পাসওয়ার্ড রিসেট OTP পাঠানো হয়েছে।`
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : bi('Could not send password reset OTP.', 'পাসওয়ার্ড রিসেট OTP পাঠানো যায়নি।')
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendResetOtp() {
    if (!resetChallenge || resetResendCooldown > 0) return;
    setError(null);
    setResentNotice(null);
    setResetResending(true);
    try {
      const res = await resendForgotPasswordOtp(resetChallenge.otpSessionId);
      setResetChallenge(res);
      setResetOtp('');
      setResetResendCooldown(25);
      setResentNotice(
        bi(
          `A fresh 6-digit OTP was sent to ${res.maskedEmail}.`,
          `${res.maskedEmail} জিমেইলে নতুন ৬ সংখ্যার OTP পাঠানো হয়েছে।`
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : bi('Could not resend OTP.', 'আবার OTP পাঠানো যায়নি।')
      );
    } finally {
      setResetResending(false);
    }
  }

  async function handleVerifyResetPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!resetChallenge) return;
    setError(null);
    setResentNotice(null);
    if (resetNewPassword.length < 6) {
      setError(
        bi(
          'New password must be at least 6 characters long.',
          'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
        )
      );
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setError(
        bi(
          'New password and confirm password do not match.',
          'নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মেলেনি।'
        )
      );
      return;
    }
    setLoading(true);
    try {
      await verifyForgotPasswordReset({
        otpSessionId: resetChallenge.otpSessionId,
        otp: resetOtp.trim(),
        newPassword: resetNewPassword,
      });
      setIdentifier(resetIdentifier.trim());
      setPassword('');
      setMode('login');
      setResetChallenge(null);
      setResetOtp('');
      setResetNewPassword('');
      setResetConfirmPassword('');
      setResentNotice(
        bi(
          'Password reset successful! You can now log in with your new password.',
          'পাসওয়ার্ড রিসেট সফল হয়েছে! এখন আপনার নতুন পাসওয়ার্ড দিয়ে লগইন করুন।'
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : bi('Could not reset password.', 'পাসওয়ার্ড রিসেট করা যায়নি।')
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo />
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-blue-500/35 bg-blue-500/10 px-3 py-1 text-[11px] font-semibold text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{bi('2-Step Gmail OTP Security', '২-স্টেপ জিমেইল OTP নিরাপত্তা')}</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-white">
            {mode === 'forgot'
              ? resetChallenge
                ? bi('Verify OTP & Set New Password', 'OTP দিয়ে নতুন পাসওয়ার্ড দিন')
                : bi('Forgot Password?', 'পাসওয়ার্ড ভুলে গেছেন?')
              : challenge
                ? bi('2-Step Login Verification', '২-স্টেপ লগইন ভেরিফিকেশন')
                : bi('Log In to AM Boost Service', 'AM Boost Service-এ লগইন করুন')}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {mode === 'forgot'
              ? resetChallenge
                ? bi(
                    `Enter the 6-digit OTP sent to ${resetChallenge.maskedEmail} and choose a new password.`,
                    `${resetChallenge.maskedEmail} জিমেইলে পাঠানো ৬ সংখ্যার OTP ও নতুন পাসওয়ার্ড দিন।`
                  )
                : bi(
                    'Enter your registered Gmail address or phone number. We will send a 6-digit verification OTP to your Gmail.',
                    'আপনার নিবন্ধিত জিমেইল বা ফোন নম্বর দিন। পাসওয়ার্ড রিসেটের জন্য জিমেইলে ৬ সংখ্যার OTP যাবে।'
                  )
              : challenge
                ? bi(
                    'Enter the 6-digit OTP sent to your registered Gmail to finish signing in.',
                    'লগইন সম্পন্ন করতে আপনার নিবন্ধিত জিমেইলে পাঠানো ৬ সংখ্যার OTP বসান।'
                  )
                : bi(
                    'Enter your Email or Phone Number and password. A verification OTP will be sent to your Gmail.',
                    'আপনার ইমেইল বা ফোন নম্বর এবং পাসওয়ার্ড দিন। এরপর জিমেইলে একটি ভেরিফিকেশন OTP যাবে।'
                  )}
          </p>
        </div>

        {activeUser && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <span>
              {bi('Currently signed in as', 'বর্তমানে লগইন করা আছে:')}{' '}
              <strong>{activeUser.name}</strong> ({activeUser.role}).{' '}
              {bi('Logging in here switches your session.', 'এখানে লগইন করলে সেশন পরিবর্তন হবে।')}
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

        {mode === 'forgot' ? (
          resetChallenge ? (
            <form onSubmit={handleVerifyResetPassword} className="space-y-4">
              <div className="rounded-xl border border-blue-500/35 bg-blue-500/10 px-3.5 py-2.5 text-xs text-blue-200">
                {bi('OTP sent to:', 'OTP পাঠানো হয়েছে:')}{' '}
                <strong className="font-mono">{resetChallenge.maskedEmail}</strong>
              </div>

              <div>
                <label htmlFor="resetOtp" className="mb-1 block text-xs font-medium text-slate-300">
                  {bi('6-Digit Gmail OTP', '৬ সংখ্যার জিমেইল OTP')}
                </label>
                <input
                  id="resetOtp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-center font-mono text-lg font-bold tracking-[0.4em] text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="resetNewPass"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  {bi('New Password (min 6 chars)', 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}
                </label>
                <PasswordInput
                  id="resetNewPass"
                  required
                  autoComplete="new-password"
                  value={resetNewPassword}
                  onChange={setResetNewPassword}
                />
              </div>

              <div>
                <label
                  htmlFor="resetConfirmPass"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  {bi('Confirm New Password', 'নতুন পাসওয়ার্ড নিশ্চিত করুন')}
                </label>
                <PasswordInput
                  id="resetConfirmPass"
                  required
                  autoComplete="new-password"
                  value={resetConfirmPassword}
                  onChange={setResetConfirmPassword}
                />
              </div>

              {resentNotice && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                  {resentNotice}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || resetOtp.length < 6}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-semibold text-white transition hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                <span>{bi('Reset Password & Save', 'পাসওয়ার্ড রিসেট ও সেভ করুন')}</span>
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setResetChallenge(null);
                    setResetOtp('');
                    setError(null);
                    setResentNotice(null);
                  }}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{bi('Change Email', 'ইমেইল পরিবর্তন')}</span>
                </button>
                <button
                  type="button"
                  disabled={resetResending || resetResendCooldown > 0}
                  onClick={() => void handleResendResetOtp()}
                  className="font-semibold text-blue-400 hover:underline disabled:text-slate-500"
                >
                  {resetResendCooldown > 0
                    ? bi(`Resend in ${resetResendCooldown}s`, `পুনরায় পাঠান (${resetResendCooldown}s)`)
                    : bi('Resend OTP', 'আবার OTP পাঠান')}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRequestResetOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="resetIdentifier"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  {bi('Registered Gmail or Phone Number', 'নিবন্ধিত জিমেইল বা ফোন নম্বর')}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="resetIdentifier"
                    type="text"
                    required
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder={bi('you@gmail.com or +88017...', 'you@gmail.com অথবা +88017...')}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                  />
                </div>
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
                  <KeyRound className="h-4 w-4" />
                )}
                <span>{bi('Send Reset OTP to Gmail', 'জিমেইলে রিসেট OTP পাঠান')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setResentNotice(null);
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{bi('Back to Log In', 'লগইনে ফিরে যান')}</span>
              </button>
            </form>
          )
        ) : challenge ? (
          <OtpChallengeBox
            key={challenge.otpSessionId}
            challenge={challenge}
            otp={otp}
            onOtpChange={setOtp}
            onVerify={handleVerifyOtp}
            onResend={handleResendOtp}
            onBack={() => {
              setChallenge(null);
              setOtp('');
              setError(null);
              setResentNotice(null);
            }}
            verifying={loading}
            error={error}
            notice={resentNotice}
            submitLabel={bi('Verify OTP & Log In', 'OTP ভেরিফাই করে লগইন করুন')}
            backLabel={bi('Back to Login', 'লগইনে ফিরে যান')}
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {resentNotice && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                {resentNotice}
              </div>
            )}

            <div>
              <label htmlFor="identifier" className="mb-1 block text-xs font-medium text-slate-300">
                {bi('Email or Phone Number', 'ইমেইল বা ফোন নম্বর')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={bi('you@gmail.com or +88017...', 'you@gmail.com অথবা +88017...')}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-medium text-slate-300">
                  {bi('Password', 'পাসওয়ার্ড')}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetIdentifier(identifier);
                    setMode('forgot');
                    setError(null);
                    setResentNotice(null);
                  }}
                  className="text-xs font-semibold text-blue-400 hover:underline"
                >
                  {bi('Forgot Password?', 'পাসওয়ার্ড ভুলে গেছেন?')}
                </button>
              </div>
              <PasswordInput
                id="password"
                required
                autoComplete="current-password"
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
                <LogIn className="h-4 w-4" />
              )}
              <span>{bi('Continue & Send OTP', 'এগিয়ে যান (OTP পাঠান)')}</span>
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-slate-400">
          {bi('New to AM Boost Service?', 'AM Boost Service-এ নতুন?')}{' '}
          <Link
            href={nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : '/signup'}
            className="font-semibold text-blue-400 hover:underline"
          >
            {bi('Sign up first', 'প্রথমে সাইন আপ করুন')}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
