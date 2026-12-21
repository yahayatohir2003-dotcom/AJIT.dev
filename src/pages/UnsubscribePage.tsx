import { useEffect, useState } from 'react';
import { AlertCircle, BellOff, CheckCircle2, Loader2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';
import { isSupabaseConfigured } from '../lib/supabase';
import { unsubscribeByToken } from '../services/readerService';

export function UnsubscribePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [state, setState] = useState<'loading' | 'success' | 'already' | 'invalid' | 'error'>(
    'loading'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Unsubscribe | AJIT.dev Insights';
    return () => {
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, []);

  useEffect(() => {
    if (!token) {
      setState('invalid');
      return;
    }
    if (!isSupabaseConfigured) {
      setState('error');
      setErrorMessage('Subscription service is currently unavailable.');
      return;
    }

    let cancelled = false;
    unsubscribeByToken(token)
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
          setState('invalid');
          return;
        }
        setState(res.alreadyUnsubscribed ? 'already' : 'success');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState('error');
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to process your unsubscribe link.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-5 py-12 text-ink-primary">
      <div className="w-full max-w-md">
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

        <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          {state === 'loading' && (
            <div className="py-6">
              <Loader2 className="mx-auto h-7 w-7 animate-spin text-gold" />
              <p className="mt-3 text-sm text-ink-secondary">
                Updating your email preferences...
              </p>
            </div>
          )}

          {(state === 'success' || state === 'already') && (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-bold text-ink-primary">
                {state === 'already' ? 'Already Unsubscribed' : 'You Have Unsubscribed'}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                You will no longer receive new article email announcements from AJIT.dev. You can
                re-subscribe anytime from your reader account.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Link
                  to="/insights"
                  className="inline-flex items-center justify-center rounded-xl bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
                >
                  Browse Insights
                </Link>
                <Link
                  to="/reader/login"
                  className="inline-flex items-center justify-center rounded-xl border border-line bg-navy px-5 py-2.5 text-xs font-medium text-ink-primary hover:border-gold/60 hover:text-gold"
                >
                  Manage Account
                </Link>
              </div>
            </>
          )}

          {state === 'invalid' && (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400">
                <BellOff className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 font-display text-xl font-bold text-ink-primary">
                Invalid Unsubscribe Link
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                This unsubscribe link is missing or invalid. You can manage your subscription
                directly inside your reader account.
              </p>
              <Link
                to="/reader/login"
                className="mt-6 inline-flex items-center justify-center rounded-xl bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
              >
                Sign In to Manage Subscription
              </Link>
            </>
          )}

          {state === 'error' && (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/40 bg-red-500/10 text-red-400">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 font-display text-xl font-bold text-ink-primary">
                Unable to Process Request
              </h1>
              <p className="mt-2.5 text-sm text-ink-secondary">
                {errorMessage || 'Please try again or sign in to update your preferences.'}
              </p>
              <Link
                to="/reader/login"
                className="mt-6 inline-flex items-center justify-center rounded-xl bg-gold px-5 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
              >
                Go to Reader Account
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
