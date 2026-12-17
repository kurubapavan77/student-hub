import React, { useState } from 'react';
import { CheckCircle2, LogOut, Mail, Moon, Shield, Sun } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { updateThemePreference } from '../services/firestoreService';

export function SettingsPage() {
  const { user, profile, sendPasswordReset, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleThemeSelect = async (mode: 'light' | 'dark') => {
    setTheme(mode);
    if (user && profile) {
      try {
        await updateThemePreference(user.uid, mode);
      } catch {
        // non-blocking
      }
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setError(null);
    setResetMsg(null);
    try {
      await sendPasswordReset(user.email);
      setResetMsg(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    }
  };

  const isPasswordProvider = user?.providerData?.some((p) => p.providerId === 'password');

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
          Settings
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage appearance preferences, account security, and session access.
        </p>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
        <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
          Appearance
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleThemeSelect('light')}
            className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
              theme === 'light'
                ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/30'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
            }`}
          >
            <Sun className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Light Mode</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Crisp daylight canvas</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleThemeSelect('dark')}
            className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
            }`}
          >
            <Moon className="w-5 h-5 text-indigo-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Dark Mode</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Deep navy evening workspace</p>
            </div>
          </button>
        </div>
      </div>

      {/* Account & Security */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
            Account & Security
          </h3>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-slate-500 dark:text-slate-400">Signed-in Email</span>
            <span className="font-medium text-slate-900 dark:text-white">{user?.email}</span>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <span className="text-slate-500 dark:text-slate-400">Email Verification</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-4 h-4" />
              Verified
            </span>
          </div>
        </div>

        {resetMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
            {resetMsg}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          {isPasswordProvider && (
            <button
              type="button"
              onClick={handlePasswordReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              Send Password Reset Email
            </button>
          )}
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
