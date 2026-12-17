import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { mapAuthErrorMessage, useAuth } from '../contexts/AuthContext';
import type { AppRoute } from '../types';

interface AuthPagesProps {
  mode: 'login' | 'signup' | 'forgot-password';
  onNavigate: (route: AppRoute) => void;
}

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthPages({ mode, onNavigate }: AuthPagesProps) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset } = useAuth();
  const [fullName, setFullName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [branch, setBranch] = useState('');
  const [currentYear, setCurrentYear] = useState<'' | '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | 'Graduate'>('1st Year');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      onNavigate('dashboard');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot-password') {
      setLoading(true);
      try {
        await sendPasswordReset(trimmedEmail);
        setResetSent(true);
      } catch (err) {
        setError(mapAuthErrorMessage(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setLoading(true);
      try {
        await signUpWithEmail(fullName.trim(), trimmedEmail, password, {
          collegeName: collegeName.trim(),
          branch: branch.trim(),
          currentYear,
        });
        onNavigate('dashboard');
      } catch (err) {
        setError(mapAuthErrorMessage(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    // login
    setLoading(true);
    try {
      await signInWithEmail(trimmedEmail, password);
      onNavigate('dashboard');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const heading =
    mode === 'signup'
      ? 'Create your Student Hub account'
      : mode === 'forgot-password'
        ? 'Reset your password'
        : 'Welcome back to Student Hub';

  const subtitle =
    mode === 'signup'
      ? 'Build your personalized learning roadmap, skills profile, and AI career mentor workspace.'
      : mode === 'forgot-password'
        ? 'Enter the email address associated with your account and we will send a secure reset link.'
        : 'Sign in to access your saved roadmaps, AI mentor history, and career progress.';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070B19] flex flex-col">
      <header className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0B1120]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Student Hub
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Context Panel */}
          <div className="hidden lg:flex lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#172554] p-8 text-white flex-col justify-between border border-indigo-900/40">
            <div className="space-y-4">
              <p className="text-xs font-medium tracking-wide text-indigo-200">
                College Career Ecosystem
              </p>
              <h2 className="text-2xl font-display font-bold leading-snug text-balance">
                Structured guidance from first-year exploration to internship readiness.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Your profile, roadmaps, mentor conversations, and resumes stay private to your verified account.
              </p>
            </div>

            <div className="rounded-xl overflow-hidden border border-white/10 my-6">
              <img
                src="/src/assets/images/mentor_pathway_visual_1796784851448.jpg"
                alt="Architectural blue and violet pathway geometry"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover"
              />
            </div>

            <div className="space-y-2 text-xs text-indigo-200/90">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
                <span>Protected by Firebase Authentication & per-user database rules</span>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 flex flex-col justify-center">
            <div className="space-y-2 mb-6">
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight text-balance">
                {heading}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {subtitle}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-200"
              >
                {error}
              </div>
            )}

            {mode === 'forgot-password' && resetSent ? (
              <div className="space-y-5 p-6 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Password reset email sent
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Check your inbox at <span className="font-medium">{email}</span> and follow the link to choose a new password.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <>
                {mode !== 'forgot-password' && (
                  <>
                    <button
                      type="button"
                      onClick={handleGoogle}
                      disabled={googleLoading || loading}
                      className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {googleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleMark />}
                      Continue with Google
                    </button>

                    <div className="relative my-6">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                      </div>
                      <div className="relative flex justify-center text-xs">
                        <span className="px-3 bg-white dark:bg-[#0F172A] text-slate-500 dark:text-slate-400">
                          or continue with email
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="auth-fullname" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Full Name
                        </label>
                        <input
                          id="auth-fullname"
                          type="text"
                          required
                          maxLength={100}
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Aarav Sharma"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-1">
                          <label htmlFor="auth-year" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Year
                          </label>
                          <select
                            id="auth-year"
                            value={currentYear}
                            onChange={(e) => setCurrentYear(e.target.value as typeof currentYear)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="1st Year">1st Year</option>
                            <option value="2nd Year">2nd Year</option>
                            <option value="3rd Year">3rd Year</option>
                            <option value="4th Year">4th Year</option>
                            <option value="Graduate">Graduate</option>
                          </select>
                        </div>
                        <div className="sm:col-span-1">
                          <label htmlFor="auth-branch" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Branch (Optional)
                          </label>
                          <input
                            id="auth-branch"
                            type="text"
                            maxLength={100}
                            value={branch}
                            onChange={(e) => setBranch(e.target.value)}
                            placeholder="e.g. CSE"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="sm:col-span-1">
                          <label htmlFor="auth-college" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                            College (Optional)
                          </label>
                          <input
                            id="auth-college"
                            type="text"
                            maxLength={150}
                            value={collegeName}
                            onChange={(e) => setCollegeName(e.target.value)}
                            placeholder="University name"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Address (Gmail or College Email)
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      maxLength={150}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@university.edu"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {mode !== 'forgot-password' && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                          Password
                        </label>
                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() => {
                              setError(null);
                              onNavigate('forgot-password');
                            }}
                            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-confirm" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Confirm Password
                      </label>
                      <input
                        id="auth-confirm"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || googleLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {mode === 'signup'
                      ? 'Create Account'
                      : mode === 'forgot-password'
                        ? 'Send Reset Link'
                        : 'Sign In'}
                  </button>
                </form>

                <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                  {mode === 'login' && (
                    <>
                      <span>New to Student Hub?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          onNavigate('signup');
                        }}
                        className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Create an account
                      </button>
                    </>
                  )}
                  {mode === 'signup' && (
                    <>
                      <span>Already have an account?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          onNavigate('login');
                        }}
                        className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Sign in instead
                      </button>
                    </>
                  )}
                  {mode === 'forgot-password' && (
                    <>
                      <span>Remembered your password?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          onNavigate('login');
                        }}
                        className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Back to Login
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export function EmailVerificationGate() {
  const { user, resendVerificationEmail, refreshAuthUser, logout } = useAuth();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleResend = async () => {
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      await resendVerificationEmail();
      setStatus(`Verification email sent to ${user?.email}. Please check your inbox and spam folder.`);
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheck = async () => {
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      const verified = await refreshAuthUser();
      if (!verified) {
        setStatus('Your email is not verified yet. Please click the link in your verification email first.');
      }
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#070B19] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 space-y-5">
        <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
          <MailCheck className="w-5 h-5" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Verify your email to continue
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            We sent a verification link to <span className="font-semibold text-slate-900 dark:text-white">{user?.email}</span>. Email verification protects your private student profile and roadmaps.
          </p>
        </div>

        {status && (
          <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-200">
            {status}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleCheck}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            I Verified My Email — Continue
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleResend}
            className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
          >
            Resend Verification Email
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            Sign Out & Use Another Account
          </button>
        </div>
      </div>
    </div>
  );
}
