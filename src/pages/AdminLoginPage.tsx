import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';
import { isSupabaseConfigured } from '../lib/supabase';
import { signInAdmin, verifyAdminSession } from '../services/blogService';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checkingSession, setCheckingSession] = useState<boolean>(isSupabaseConfigured);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Admin Sign In | AJIT.dev';
    return () => {
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setCheckingSession(false);
      return;
    }

    let cancelled = false;
    verifyAdminSession()
      .then((admin) => {
        if (!cancelled && admin) {
          navigate('/admin', { replace: true });
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || !isSupabaseConfigured) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both your administrator email and password.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await signInAdmin(cleanEmail, password);
      navigate('/admin', { replace: true });
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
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
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary transition-colors hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Site</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-7 shadow-card sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
                Private Access
              </p>
              <h1 className="font-display text-xl font-bold text-ink-primary">
                Admin Dashboard Sign In
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
            Authorized administrator access only. Public registration is disabled—credentials are
            managed securely through Supabase Auth.
          </p>

          {checkingSession ? (
            <div className="mt-8 flex items-center justify-center gap-2 py-8 text-sm text-ink-secondary">
              <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
              <span>Verifying session...</span>
            </div>
          ) : !isSupabaseConfigured ? (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="font-semibold text-ink-primary">
                    Supabase Configuration Required
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    Admin authentication is protected by Supabase Auth and PostgreSQL Row Level
                    Security. Add <code className="text-gold">VITE_SUPABASE_URL</code> and{' '}
                    <code className="text-gold">VITE_SUPABASE_ANON_KEY</code> to{' '}
                    <code className="text-ink-primary">.env.local</code> (or Vercel Environment
                    Variables), run <code className="text-ink-primary">supabase/schema.sql</code>,
                    and register your admin account before signing in.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-gold focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{error}</span>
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
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Sign In to Dashboard</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
