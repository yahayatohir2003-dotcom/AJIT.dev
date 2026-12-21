import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';
import { supabase } from '../lib/supabase';
import { updateReaderPassword } from '../services/readerService';

export function ReaderResetPasswordPage() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sessionReady, setSessionReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    document.title = 'Set New Password | AJIT.dev Insights';
    return () => {
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, []);

  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return;
    }

    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) {
        if (data.session) setSessionReady(true);
        setChecking(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setSessionReady(true);
        setChecking(false);
      }
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updateReaderPassword(newPassword);
      setUpdated(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-obsidian px-5 py-12 text-ink-primary">
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link
            to="/"
            aria-label={`${siteConfig.brand} Home`}
            className="inline-flex items-center focus-visible:rounded-md"
          >
            <img
              src={siteConfig.logo}
              alt={siteConfig.brand}
              width={1985}
              height={665}
              decoding="async"
              draggable={false}
              className="h-8 w-auto shrink-0 select-none object-contain transition-opacity duration-200 hover:opacity-90"
            />
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-7 shadow-card sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
                Password Recovery
              </p>
              <h1 className="font-display text-xl font-bold text-ink-primary">
                Set a New Password
              </h1>
            </div>
          </div>

          {checking ? (
            <div className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-ink-secondary">
              <Loader2 className="h-4 w-4 animate-spin text-gold" />
              <span>Validating recovery link...</span>
            </div>
          ) : updated ? (
            <div className="mt-6 space-y-4">
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <p>Your password has been updated securely.</p>
              </div>
              <Link
                to="/reader/account"
                className="inline-flex w-full items-center justify-center rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-obsidian hover:bg-gold-light"
              >
                Go to Reader Account
              </Link>
            </div>
          ) : !sessionReady ? (
            <div className="mt-6 space-y-4">
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <p>
                  This password recovery link is missing or has expired. Please request a fresh
                  reset email.
                </p>
              </div>
              <Link
                to="/reader/forgot-password"
                className="inline-flex w-full items-center justify-center rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-obsidian hover:bg-gold-light"
              >
                Request New Reset Link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="reset-new-password"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  New Password
                </label>
                <input
                  id="reset-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  Confirm New Password
                </label>
                <input
                  id="reset-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3.5 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Update Password</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
