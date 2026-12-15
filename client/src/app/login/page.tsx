'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { Loader2, Lock, LogIn, Mail } from 'lucide-react';
import { usePreferences } from '@/components/AppPreferencesProvider';
import { BrandLogo } from '@/components/BrandLogo';
import { loginUser, setStoredSession } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { bi } = usePreferences();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await loginUser({
        identifier: identifier.trim(),
        password,
      });
      setStoredSession(res.token, res.user);
      router.push(res.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : bi('Login failed.', 'লগইন ব্যর্থ হয়েছে।'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo />
          <h1 className="mt-4 text-2xl font-bold text-white">
            {bi('Log In to AM Boost Service', 'AM Boost Service-এ লগইন করুন')}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {bi(
              'Use your registered Email or Phone Number to access your Ads Manager dashboard.',
              'আপনার নিবন্ধিত ইমেইল বা ফোন নম্বর দিয়ে Ads Manager ড্যাশবোর্ডে প্রবেশ করুন।'
            )}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
                placeholder={bi('you@example.com or +88017...', 'you@example.com অথবা +88017...')}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-medium text-slate-300">
              {bi('Password', 'পাসওয়ার্ড')}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            <span>{bi('Log In', 'লগইন করুন')}</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          {bi('New to AM Boost Service?', 'AM Boost Service-এ নতুন?')}{' '}
          <Link href="/signup" className="font-semibold text-blue-400 hover:underline">
            {bi('Sign up first', 'প্রথমে সাইন আপ করুন')}
          </Link>
        </p>
      </div>
    </div>
  );
}
