import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';
import { isSupabaseConfigured } from '../lib/supabase';
import { requestPasswordReset } from '../services/readerService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ReaderForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    document.title = 'Reset Password | AJIT.dev Insights';
    return () => {
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || !isSupabaseConfigured) return;

    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await requestPasswordReset(cleanEmail);
      setSent(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to send password recovery email.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-obsidian px-5 py-12 text-ink-primary">
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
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
          <Link
            to="/reader/login"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary transition-colors hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Sign In</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-7 shadow-card sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
                Account Recovery
              </p>
              <h1 className="font-display text-xl font-bold text-ink-primary">
                Forgot Password
              </h1>
            </div>
          </div>

          {sent ? (
            <div className="mt-6 space-y-4">
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <p>
                  If a reader account exists for <strong className="text-ink-primary">{email}</strong>,
                  a secure password reset link has been sent to your inbox.
                </p>
              </div>
              <Link
                to="/reader/login"
                className="inline-flex w-full items-center justify-center rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-obsidian hover:bg-gold-light"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <p className="text-sm leading-relaxed text-ink-secondary">
                Enter the email address linked to your reader account and we&apos;ll send you a
                secure password reset link.
              </p>

              <div>
                <label
                  htmlFor="forgot-email"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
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
                disabled={submitting || !isSupabaseConfigured}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3.5 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Send Recovery Link</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
