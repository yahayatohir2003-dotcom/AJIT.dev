import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MailCheck,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchReaderSessionState,
  isDuplicateReaderEmailError,
  registerReader,
  resendVerificationEmail,
} from '../services/readerService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ReaderRegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consent, setConsent] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isDuplicateEmail, setIsDuplicateEmail] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Create Reader Account | AJIT.dev Insights';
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

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters long.';
    }
    if (password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!consent) {
      next.consent =
        'Please confirm your consent to receive new article email notifications.';
    }
    return next;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const fieldErrors = validate();
    setErrors(fieldErrors);
    setServerError(null);
    setIsDuplicateEmail(false);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await registerReader({
        fullName,
        email,
        password,
        newsletterConsent: consent,
      });

      if (result.needsEmailConfirmation) {
        setRegisteredEmail(result.email);
      } else {
        navigate('/reader/account', { replace: true });
      }
    } catch (err: unknown) {
      setIsDuplicateEmail(isDuplicateReaderEmailError(err));
      setServerError(
        err instanceof Error ? err.message : 'Unable to create your reader account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail || resending) return;
    setResending(true);
    setResendMessage(null);
    try {
      await resendVerificationEmail(registeredEmail);
      setResendMessage('Verification email resent. Please check your inbox and spam folder.');
    } catch (err: unknown) {
      setResendMessage(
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
          {registeredEmail ? (
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
                <MailCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-bold text-ink-primary">
                Verify Your Email
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                We sent a verification link to{' '}
                <span className="font-semibold text-ink-primary">{registeredEmail}</span>. Click
                the link in your inbox to verify your email and activate new article notifications.
              </p>

              {resendMessage && (
                <p className="mt-4 rounded-xl border border-line bg-navy px-4 py-2.5 text-xs text-ink-secondary">
                  {resendMessage}
                </p>
              )}

              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResend}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-navy px-4 py-3 text-xs font-semibold text-ink-primary transition-colors hover:border-gold/60 hover:text-gold disabled:opacity-60"
                >
                  {resending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Resend Verification Email</span>
                </button>
                <Link
                  to="/reader/login"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-gold px-4 py-3 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light"
                >
                  Continue to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
                  <UserPlus className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
                    Reader Membership
                  </p>
                  <h1 className="font-display text-xl font-bold text-ink-primary">
                    Never Miss an Insight
                  </h1>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                Create a free reader account to receive email announcements whenever new technical
                articles are published. Articles remain free to read without an account.
              </p>

              {!isSupabaseConfigured ? (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    Reader registration requires Supabase configuration (
                    <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>).
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="reader-fullname"
                      className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                    >
                      Full Name
                    </label>
                    <input
                      id="reader-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
                      }}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-red-400">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reader-email"
                      className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                    >
                      Email Address
                    </label>
                    <input
                      id="reader-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                      }}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="reader-password"
                      className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                    >
                      Password
                    </label>
                    <input
                      id="reader-password"
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                      }}
                      placeholder="Minimum 8 characters"
                      className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                    />
                    {errors.password && (
                      <p className="mt-1 text-xs text-red-400">{errors.password}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reader-confirm-password"
                      className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="reader-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errors.confirmPassword)
                          setErrors((p) => ({ ...p, confirmPassword: '' }));
                      }}
                      placeholder="Re-enter your password"
                      className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                    />
                    {errors.confirmPassword && (
                      <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>
                    )}
                  </div>

                  {/* Explicit Newsletter Consent */}
                  <div className="rounded-xl border border-line bg-navy/60 p-3.5">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => {
                          setConsent(e.target.checked);
                          if (errors.consent) setErrors((p) => ({ ...p, consent: '' }));
                        }}
                        className="mt-0.5 h-4 w-4 rounded border-line bg-obsidian accent-[#C49A54]"
                      />
                      <span className="text-xs leading-relaxed text-ink-secondary">
                        I consent to receive email notifications from{' '}
                        <span className="text-ink-primary">AJIT.dev</span> when new articles are
                        published. My email is never shared publicly and I can unsubscribe in one
                        click at any time.
                      </span>
                    </label>
                    {errors.consent && (
                      <p className="mt-2 text-xs text-red-400">{errors.consent}</p>
                    )}
                  </div>

                  {serverError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                        <span>{serverError}</span>
                      </div>
                      {isDuplicateEmail && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 pl-6">
                          <Link
                            to={`/reader/login?email=${encodeURIComponent(
                              email.trim().toLowerCase()
                            )}&from=register`}
                            className="inline-flex items-center justify-center rounded-lg bg-gold px-3 py-1.5 font-semibold text-obsidian transition-colors hover:bg-gold-light"
                          >
                            Sign In to Existing Account
                          </Link>
                          <Link
                            to="/reader/forgot-password"
                            className="inline-flex items-center justify-center rounded-lg border border-line bg-navy px-3 py-1.5 font-medium text-ink-primary transition-colors hover:border-gold/60 hover:text-gold"
                          >
                            Reset Password
                          </Link>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3.5 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Creating Account...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Create Reader Account</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-2 pt-2 text-xs text-ink-secondary">
                    <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    <span>Secured with Supabase Auth · Email verification required</span>
                  </div>
                </form>
              )}

              <div className="mt-6 border-t border-line pt-4 text-center text-xs text-ink-secondary">
                Already have a reader account?{' '}
                <Link to="/reader/login" className="font-semibold text-gold hover:text-gold-light">
                  Sign In
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
