import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BellOff,
  CheckCircle2,
  Loader2,
  LogIn,
  MailCheck,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchReaderSessionState,
  resendVerificationEmail,
  setReaderSubscriptionStatus,
} from '../services/readerService';
import type { ReaderSessionState } from '../types/reader';

interface NewsletterBannerProps {
  compact?: boolean;
}

export function NewsletterBanner({ compact = false }: NewsletterBannerProps) {
  const [sessionState, setSessionState] = useState<ReaderSessionState>({ status: 'signed_out' });
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [updating, setUpdating] = useState(false);
  const [resubscribeConsent, setResubscribeConsent] = useState(false);
  const [resending, setResending] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const account = sessionState.status === 'ready' ? sessionState.account : null;
  const incompleteUser =
    sessionState.status === 'incomplete_profile' ? sessionState.user : null;

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    fetchReaderSessionState()
      .then((state) => {
        if (!cancelled) setSessionState(state);
      })
      .catch(() => {
        // Silently treat as logged-out visitor on public pages
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleSubscription = async () => {
    if (!account || updating) return;
    const nextSubscribed = !account.subscription.is_subscribed;
    if (nextSubscribed && !resubscribeConsent) {
      setFeedback({
        type: 'error',
        message: 'Please confirm your consent checkbox before subscribing.',
      });
      return;
    }

    setUpdating(true);
    setFeedback(null);

    try {
      const updated = await setReaderSubscriptionStatus(
        account.userId,
        nextSubscribed,
        nextSubscribed ? { explicitConsent: true } : undefined
      );
      setSessionState({
        status: 'ready',
        account: { ...account, subscription: updated },
      });
      setResubscribeConsent(false);
      setFeedback({
        type: 'success',
        message: nextSubscribed
          ? account.emailVerified
            ? 'Subscribed! You will receive new AJIT.dev Insights directly in your inbox.'
            : 'Subscribed! Please verify your email address to activate email deliveries.'
          : 'You have unsubscribed from new article email notifications.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to update your subscription right now.',
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleResendVerification = async () => {
    if (!account || resending) return;
    setResending(true);
    setFeedback(null);
    try {
      await resendVerificationEmail(account.email);
      setFeedback({
        type: 'success',
        message: `Verification link sent to ${account.email}.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to resend verification email.',
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <motion.aside
      aria-label="Newsletter Subscription"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`relative overflow-hidden rounded-2xl border border-gold/30 bg-surface ${
        compact ? 'p-6 sm:p-8' : 'p-7 sm:p-10'
      }`}
    >
      {/* Subtle architectural accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold/[0.07] blur-[70px]"
      />

      <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.18em] text-gold">
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AJIT.dev Insights Newsletter</span>
          </div>

          <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Never Miss an Insight
          </h3>

          <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
            Subscribe to receive practical technology articles, tutorials and updates directly in
            your inbox.
          </p>

          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            <span>
              Articles stay free to read and share without an account. Verified opt-in only—one-click
              unsubscribe anytime.
            </span>
          </p>
        </div>

        {/* Right Controls */}
        <div className="w-full shrink-0 lg:w-auto lg:min-w-[300px]">
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-line bg-navy/80 px-5 py-4 text-xs text-ink-secondary">
              <Loader2 className="h-4 w-4 animate-spin text-gold" />
              <span>Checking reader status...</span>
            </div>
          ) : account ? (
            <div className="space-y-3 rounded-xl border border-line bg-navy/80 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold text-ink-primary">
                    {account.profile.full_name}
                  </p>
                  <p className="font-mono text-[11px] text-ink-secondary">
                    {account.subscription.is_subscribed ? 'Subscribed' : 'Unsubscribed'} ·{' '}
                    <span
                      className={
                        account.emailVerified ? 'text-emerald-400' : 'text-amber-300'
                      }
                    >
                      {account.emailVerified ? 'Verified' : 'Verify Email'}
                    </span>
                  </p>
                </div>

                <Link
                  to="/reader/account"
                  aria-label="Open reader account"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:border-gold/60 hover:text-gold"
                >
                  <User className="h-4 w-4" />
                </Link>
              </div>

              {!account.emailVerified && (
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendVerification}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
                >
                  <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{resending ? 'Sending link...' : 'Resend Verification Email'}</span>
                </button>
              )}

              {!account.subscription.is_subscribed && (
                <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-surface/80 p-2.5 text-[11px] leading-relaxed text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={resubscribeConsent}
                    onChange={(e) => setResubscribeConsent(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-line bg-obsidian accent-[#C49A54]"
                  />
                  <span>I give explicit consent to receive new article email notifications.</span>
                </label>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={
                    updating || (!account.subscription.is_subscribed && !resubscribeConsent)
                  }
                  onClick={handleToggleSubscription}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    account.subscription.is_subscribed
                      ? 'border border-line bg-surface text-ink-primary hover:border-amber-400/60 hover:text-amber-200'
                      : 'bg-gold text-obsidian hover:bg-gold-light'
                  }`}
                >
                  {updating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : account.subscription.is_subscribed ? (
                    <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {account.subscription.is_subscribed ? 'Unsubscribe' : 'Subscribe'}
                  </span>
                </button>

                <Link
                  to="/reader/account"
                  className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                >
                  Account
                </Link>
              </div>
            </div>
          ) : incompleteUser ? (
            <div className="space-y-3 rounded-xl border border-gold/35 bg-navy/85 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/35 bg-gold/10 text-gold">
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold text-ink-primary">
                    {incompleteUser.email}
                  </p>
                  <p className="font-mono text-[11px] text-ink-secondary">
                    Reader setup incomplete ·{' '}
                    <span
                      className={
                        incompleteUser.emailVerified ? 'text-emerald-400' : 'text-amber-300'
                      }
                    >
                      {incompleteUser.emailVerified ? 'Verified' : 'Verify Email'}
                    </span>
                  </p>
                </div>
              </div>

              <Link
                to="/reader/account"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-semibold text-obsidian transition-colors hover:bg-gold-light"
              >
                <span>Complete Reader Setup</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              <p className="text-[11px] leading-relaxed text-ink-secondary">
                Finish your profile and choose your newsletter preference—no new account required.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                to="/reader/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3.5 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Create Reader Account</span>
              </Link>
              <Link
                to="/reader/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-navy px-5 py-3 text-sm font-medium text-ink-primary transition-colors hover:border-gold/60 hover:text-gold"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Reader Sign In</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </motion.aside>
  );
}
