import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, Loader2, LogIn, Mail } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchReaderSessionState,
  resendVerificationEmail,
  signInReader,
} from '../services/readerService';

export function ReaderLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(() => searchParams.get('email') || '');
  const fromRegister = searchParams.get('from') === 'register';
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Reader Sign In | AJIT.dev Insights';
    return () => {
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    fetchReaderSessionState()
      .then((state) => {
        if (state.status !== 'signed_out') {
          navigate('/reader/account', { replace: true });
        }
      })
      .catch(() => {});
  }, [navigate]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || !isSupabaseConfigured) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setShowResend(false);
    setResendNotice(null);

    try {
      await signInReader(cleanEmail, password);
      navigate('/reader/account', { replace: true });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Invalid email or password.';
      setError(msg);
      if (msg.toLowerCase().includes('confirm') || msg.toLowerCase().includes('verif')) {
        setShowResend(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim() || resending) return;
    setResending(true);
    setResendNotice(null);
    try {
      await resendVerificationEmail(email.trim());
      setResendNotice('Verification email sent. Please check your inbox and spam folder.');
    } catch (err: unknown) {
      setResendNotice(
        err instanceof Error ? err.message : 'Unable to resend verification email.'
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-obsidian px-5 py-12 text-ink-primary">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-45 [mask-image:radial-gradient(ellipse_65%_65%_at_50%_40%,#000_40%,transparent_100%)]"
      />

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
            to="/insights"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary transition-colors hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Insights</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-7 shadow-card sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
              <LogIn className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
                Reader Account
              </p>
              <h1 className="font-display text-xl font-bold text-ink-primary">
                Sign In to AJIT.dev
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            Manage your reader profile and email notification preferences for new Insights articles.
          </p>

          {fromRegister && (
            <div className="mt-4 rounded-xl border border-gold/30 bg-gold/10 px-4 py-3 text-xs leading-relaxed text-ink-primary">
              Sign in with your existing credentials to access or finish setting up your reader
              profile and newsletter preferences.
            </div>
          )}

          {!isSupabaseConfigured ? (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Reader sign-in requires Supabase configuration (<code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code>).
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="reader-login-email"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  Email Address
                </label>
                <input
                  id="reader-login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="reader-login-password"
                    className="block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                  >
                    Password
                  </label>
                  <Link
                    to="/reader/forgot-password"
                    className="font-mono text-[11px] text-gold hover:text-gold-light"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="reader-login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                  </div>
                  {showResend && (
                    <button
                      type="button"
                      disabled={resending}
                      onClick={handleResend}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-gold/60 bg-gold/15 px-3 py-1.5 text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian disabled:opacity-50"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{resending ? 'Sending...' : 'Resend Verification Email'}</span>
                    </button>
                  )}
                </div>
              )}

              {resendNotice && (
                <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  {resendNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3.5 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-line pt-4 text-center text-xs text-ink-secondary">
            New to AJIT.dev Insights?{' '}
            <Link to="/reader/register" className="font-semibold text-gold hover:text-gold-light">
              Create a free reader account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
