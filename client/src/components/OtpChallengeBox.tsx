'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ExternalLink, KeyRound, Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { OtpChallengeResponse } from '@/lib/api';
import { usePreferences } from './AppPreferencesProvider';

interface OtpChallengeBoxProps {
  challenge: OtpChallengeResponse;
  otp: string;
  onOtpChange: (value: string) => void;
  onVerify: (e: React.FormEvent<HTMLFormElement>) => void;
  onResend: () => Promise<void>;
  onBack: () => void;
  verifying: boolean;
  error: string | null;
  notice?: string | null;
  submitLabel: string;
  backLabel: string;
}

export function OtpChallengeBox({
  challenge,
  otp,
  onOtpChange,
  onVerify,
  onResend,
  onBack,
  verifying,
  error,
  notice,
  submitLabel,
  backLabel,
}: OtpChallengeBoxProps) {
  const { bi } = usePreferences();
  const [cooldown, setCooldown] = useState(25);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleResendClick() {
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      await onResend();
      setCooldown(25);
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={onVerify} className="space-y-4">
      <div className="rounded-xl border border-blue-500/35 bg-blue-500/10 p-3.5 text-xs leading-relaxed text-blue-200">
        <div className="flex items-start gap-2.5">
          <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
          <div>
            <p className="font-semibold text-white">
              {bi(
                `6-Digit Verification OTP Sent to ${challenge.maskedEmail}`,
                `${challenge.maskedEmail} জিমেইলে ৬ সংখ্যার OTP পাঠানো হয়েছে`
              )}
            </p>
            <p className="mt-0.5 text-[11px] opacity-90">
              {bi(
                `Open ${challenge.maskedEmail} Gmail inbox (check Primary, Updates, All Mail, or Spam). Valid for ${Math.round(
                  challenge.expiresInSeconds / 60
                )} minutes.`,
                `${challenge.maskedEmail} জিমেইলের Primary, Updates, All Mail বা Spam ফোল্ডার চেক করুন। মেয়াদ ${Math.round(
                  challenge.expiresInSeconds / 60
                )} মিনিট।`
              )}
            </p>
            <a
              href="https://mail.google.com/mail/u/0/#search/AM+Boost+Service"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-blue-400/40 bg-blue-500/20 px-2 py-0.5 text-[11px] font-semibold text-blue-100 hover:bg-blue-500/30"
            >
              <span>{bi('Open Gmail Search', 'জিমেইল ইনবক্স খুলুন')}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="otp-code" className="mb-1.5 block text-xs font-medium text-slate-300">
          {bi('Enter 6-Digit OTP Code', '৬ সংখ্যার OTP কোড লিখুন')}
        </label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => onOtpChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-9 pr-3 text-center font-mono text-lg font-extrabold tracking-[0.4em] text-white placeholder-slate-600 outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={verifying || otp.length !== 6}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-semibold text-white transition hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60"
      >
        {verifying ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
        <span>{submitLabel}</span>
      </button>

      <div className="flex items-center justify-between gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{backLabel}</span>
        </button>

        <button
          type="button"
          disabled={cooldown > 0 || resending}
          onClick={() => void handleResendClick()}
          className="inline-flex items-center gap-1 font-semibold text-blue-400 hover:underline disabled:text-slate-500 disabled:no-underline"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
          <span>
            {cooldown > 0
              ? bi(`Resend OTP (${cooldown}s)`, `পুনরায় পাঠান (${cooldown}s)`)
              : bi('Resend OTP', 'আবার OTP পাঠান')}
          </span>
        </button>
      </div>
    </form>
  );
}
