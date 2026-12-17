'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { usePreferences } from './AppPreferencesProvider';

interface PasswordInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minLength?: number;
  required?: boolean;
  autoComplete?: string;
}

export function PasswordInput({
  id,
  value,
  onChange,
  placeholder = '••••••••',
  minLength,
  required = false,
  autoComplete,
}: PasswordInputProps) {
  const { bi } = usePreferences();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative">
      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      <input
        id={id}
        type={showPassword ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-10 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={
          showPassword
            ? bi('Hide password', 'পাসওয়ার্ড লুকান')
            : bi('Show password', 'পাসওয়ার্ড দেখুন')
        }
        title={
          showPassword
            ? bi('Hide password', 'পাসওয়ার্ড লুকান')
            : bi('Show password', 'পাসওয়ার্ড দেখুন')
        }
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-white"
      >
        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
