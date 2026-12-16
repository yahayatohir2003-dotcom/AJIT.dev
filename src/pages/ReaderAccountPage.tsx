import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  BellOff,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  Save,
  User,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchCurrentReaderAccount,
  requestPasswordReset,
  resendVerificationEmail,
  setReaderSubscriptionStatus,
  signOutReader,
  updateReaderFullName,
} from '../services/readerService';
import type { ReaderAccountData } from '../types/reader';
import { formatArticleDate } from '../utils/articleFormat';

export function ReaderAccountPage() {
  const navigate = useNavigate();
  const [account, setAccount] = useState<ReaderAccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');

  const [savingName, setSavingName] = useState(false);
  const [togglingSub, setTogglingSub] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    document.title = 'Reader Account | AJIT.dev Insights';
    return () => {
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, []);

  const loadAccount = useCallback(async () => {
    if (!isSupabaseConfigured) {
      navigate('/reader/login', { replace: true });
      return;
    }

    try {
      const data = await fetchCurrentReaderAccount({ autoCreate: true });
      if (!data) {
        navigate('/reader/login', { replace: true });
        return;
      }
      setAccount(data);
      setFullName(data.profile.full_name);
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load your reader account.',
      });
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadAccount();
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        navigate('/reader/login', { replace: true });
      }
    });
    return () => listener.subscription.unsubscribe();
  }, [loadAccount, navigate]);

  const handleSaveName = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!account || savingName) return;
    setNotice(null);
    setSavingName(true);

    try {
      const updatedProfile = await updateReaderFullName(account.userId, fullName);
      setAccount((prev) => (prev ? { ...prev, profile: updatedProfile } : prev));
      setNotice({ type: 'success', message: 'Your display name has been updated.' });
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save your name.',
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleToggleSubscription = async () => {
    if (!account || togglingSub) return;
    const nextState = !account.subscription.is_subscribed;
    setNotice(null);
    setTogglingSub(true);

    try {
      const updatedSub = await setReaderSubscriptionStatus(account.userId, nextState);
      setAccount((prev) => (prev ? { ...prev, subscription: updatedSub } : prev));
      setNotice({
        type: 'success',
        message: nextState
          ? account.emailVerified
            ? 'You are subscribed to receive new AJIT.dev Insights articles.'
            : 'Subscription saved. Verify your email address to begin receiving article emails.'
          : 'You have unsubscribed from new article email notifications.',
      });
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to update subscription preferences.',
      });
    } finally {
      setTogglingSub(false);
    }
  };

  const handlePasswordRecovery = async () => {
    if (!account || sendingReset) return;
    setNotice(null);
    setSendingReset(true);
    try {
      await requestPasswordReset(account.email);
      setNotice({
        type: 'success',
        message: `A secure password reset link has been sent to ${account.email}.`,
      });
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send password reset email.',
      });
    } finally {
      setSendingReset(false);
    }
  };

  const handleResendVerification = async () => {
    if (!account || resendingVerify) return;
    setNotice(null);
    setResendingVerify(true);
    try {
      await resendVerificationEmail(account.email);
      setNotice({
        type: 'success',
        message: `Verification email resent to ${account.email}.`,
      });
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to resend verification email.',
      });
    } finally {
      setResendingVerify(false);
    }
  };

  const handleSignOut = async () => {
    await signOutReader();
    navigate('/reader/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-ink-primary">
      <Navbar />

      <main id="main-content" className="flex-1 pt-28 pb-24 sm:pt-32">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/insights"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary transition-colors hover:text-gold"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Insights</span>
            </Link>

            {account && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 font-mono text-xs text-ink-primary transition-colors hover:border-red-400/60 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface p-12 text-sm text-ink-secondary">
              <Loader2 className="h-4 w-4 animate-spin text-gold" />
              <span>Loading your reader account...</span>
            </div>
          ) : account ? (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-gold">
                  Reader Dashboard
                </p>
                <h1 className="mt-1 font-display text-3xl font-bold text-ink-primary">
                  Welcome, {account.profile.full_name}
                </h1>
                <p className="mt-2 text-sm text-ink-secondary">
                  Manage your profile details, newsletter preferences, and account security.
                </p>
              </div>

              {notice && (
                <div
                  role={notice.type === 'error' ? 'alert' : 'status'}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
                    notice.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  {notice.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                  )}
                  <p>{notice.message}</p>
                </div>
              )}

              {/* Email Verification Alert (if pending) */}
              {!account.emailVerified && (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                    <div>
                      <p className="font-display text-sm font-semibold text-ink-primary">
                        Email Verification Pending
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
                        Only verified email addresses receive new article notifications. Please
                        click the confirmation link sent to {account.email}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={resendingVerify}
                    onClick={handleResendVerification}
                    className="shrink-0 rounded-xl border border-gold/60 bg-gold/15 px-4 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian disabled:opacity-60"
                  >
                    {resendingVerify ? 'Sending...' : 'Resend Link'}
                  </button>
                </div>
              )}

              {/* Newsletter Subscription Card */}
              <div className="rounded-2xl border border-line bg-surface p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                        account.subscription.is_subscribed
                          ? 'border-gold/35 bg-gold/10 text-gold'
                          : 'border-line bg-navy text-ink-secondary'
                      }`}
                    >
                      {account.subscription.is_subscribed ? (
                        <Bell className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <BellOff className="h-5 w-5" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-semibold text-ink-primary">
                          New Article Notifications
                        </h2>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                            account.subscription.is_subscribed
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-line bg-navy text-ink-secondary'
                          }`}
                        >
                          {account.subscription.is_subscribed ? 'Subscribed' : 'Unsubscribed'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-ink-secondary">
                        {account.subscription.is_subscribed
                          ? `Active since ${formatArticleDate(
                              account.subscription.subscribed_at || account.subscription.created_at
                            )}. You receive one clean email whenever a new Insight is published.`
                          : 'You will not receive new article announcement emails until you re-subscribe.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={togglingSub}
                    onClick={handleToggleSubscription}
                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      account.subscription.is_subscribed
                        ? 'border border-line bg-navy text-ink-primary hover:border-amber-400/60 hover:text-amber-200'
                        : 'bg-gold text-obsidian hover:bg-gold-light'
                    }`}
                  >
                    {togglingSub && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>
                      {account.subscription.is_subscribed ? 'Unsubscribe' : 'Re-subscribe'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Profile Details Card */}
              <form
                onSubmit={handleSaveName}
                className="rounded-2xl border border-line bg-surface p-6"
              >
                <div className="flex items-center gap-2.5 text-gold">
                  <User className="h-4 w-4" aria-hidden="true" />
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.16em]">
                    Account Information
                  </h2>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="account-fullname"
                      className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                    >
                      Full Name
                    </label>
                    <input
                      id="account-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary focus:border-gold focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="account-email"
                      className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                    >
                      Email Address
                    </label>
                    <input
                      id="account-email"
                      type="email"
                      readOnly
                      value={account.email}
                      className="w-full cursor-not-allowed rounded-xl border border-line bg-obsidian/70 px-4 py-3 text-sm text-ink-secondary"
                    />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-4 border-t border-line/70 pt-4">
                  <span className="font-mono text-[11px] text-ink-secondary">
                    Email status:{' '}
                    <span className={account.emailVerified ? 'text-emerald-400' : 'text-amber-300'}>
                      {account.emailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </span>

                  <button
                    type="submit"
                    disabled={savingName || fullName.trim() === account.profile.full_name}
                    className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingName ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Save Name</span>
                  </button>
                </div>
              </form>

              {/* Password Recovery Card */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-electric/35 bg-electric/10 text-electric">
                    <KeyRound className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-ink-primary">
                      Password &amp; Security
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      Change your password securely via a verified one-time email recovery link.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={sendingReset}
                  onClick={handlePasswordRecovery}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-line bg-navy px-4 py-2.5 text-xs font-semibold text-ink-primary transition-colors hover:border-gold/60 hover:text-gold disabled:opacity-60"
                >
                  {sendingReset && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Send Password Reset Email</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}
