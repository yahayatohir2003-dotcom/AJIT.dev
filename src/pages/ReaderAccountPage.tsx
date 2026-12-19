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
  ShieldCheck,
  User,
  UserCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  completeReaderProfile,
  fetchReaderSessionState,
  requestPasswordReset,
  resendVerificationEmail,
  setReaderSubscriptionStatus,
  signOutReader,
  updateReaderFullName,
} from '../services/readerService';
import type { ReaderAccountData, ReaderIncompleteProfileData } from '../types/reader';
import { formatArticleDate } from '../utils/articleFormat';

export function ReaderAccountPage() {
  const navigate = useNavigate();
  const [account, setAccount] = useState<ReaderAccountData | null>(null);
  const [incompleteUser, setIncompleteUser] = useState<ReaderIncompleteProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [onboardingConsent, setOnboardingConsent] = useState(false);
  const [resubscribeConsent, setResubscribeConsent] = useState(false);

  const [completingProfile, setCompletingProfile] = useState(false);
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
      const sessionState = await fetchReaderSessionState({ throwOnSchemaError: true });
      if (sessionState.status === 'signed_out') {
        navigate('/reader/login', { replace: true });
        return;
      }

      if (sessionState.status === 'incomplete_profile') {
        setAccount(null);
        setIncompleteUser(sessionState.user);
        setFullName(sessionState.user.suggestedName);
        return;
      }

      setIncompleteUser(null);
      setAccount(sessionState.account);
      setFullName(sessionState.account.profile.full_name);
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

  const handleCompleteProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!incompleteUser || completingProfile) return;

    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setNotice({
        type: 'error',
        message: 'Please enter your full name (at least 2 characters).',
      });
      return;
    }

    setNotice(null);
    setCompletingProfile(true);
    const hadExistingSub = incompleteUser.hasSubscription;
    try {
      const completed = await completeReaderProfile({
        fullName: cleanName,
        newsletterConsent: hadExistingSub ? false : onboardingConsent,
      });
      setIncompleteUser(null);
      setAccount(completed);
      setFullName(completed.profile.full_name);
      setResubscribeConsent(false);
      setNotice({
        type: 'success',
        message: hadExistingSub
          ? 'Reader profile saved! Your existing newsletter preference and history have been preserved.'
          : completed.subscription.is_subscribed
            ? completed.emailVerified
              ? 'Reader profile completed! You are subscribed and verified to receive new AJIT.dev Insights.'
              : 'Reader profile completed! Please verify your email address to activate new article email deliveries.'
            : 'Reader profile completed! You are not subscribed to newsletter emails and can opt in anytime below.',
      });
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to complete your reader profile.',
      });
    } finally {
      setCompletingProfile(false);
    }
  };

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
    if (nextState && !resubscribeConsent) {
      setNotice({
        type: 'error',
        message: 'Please tick the consent box before subscribing to email notifications.',
      });
      return;
    }

    setNotice(null);
    setTogglingSub(true);

    try {
      const updatedSub = await setReaderSubscriptionStatus(
        account.userId,
        nextState,
        nextState ? { explicitConsent: true } : undefined
      );
      setAccount((prev) => (prev ? { ...prev, subscription: updatedSub } : prev));
      setResubscribeConsent(false);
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
    const targetEmail = account?.email ?? incompleteUser?.email;
    if (!targetEmail || resendingVerify) return;
    setNotice(null);
    setResendingVerify(true);
    try {
      await resendVerificationEmail(targetEmail);
      setNotice({
        type: 'success',
        message: `Verification email resent to ${targetEmail}.`,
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

            {(account || incompleteUser) && (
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
          ) : incompleteUser ? (
            <div className="space-y-6">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-gold">
                  Reader Onboarding
                </p>
                <h1 className="mt-1 font-display text-3xl font-bold text-ink-primary">
                  Complete Your Reader Profile
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Your account is already signed in. Finish setting up your AJIT.dev reader profile
                  and choose your newsletter preference below—no need to create a second account.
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

              {!incompleteUser.emailVerified && (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                    <div>
                      <p className="font-display text-sm font-semibold text-ink-primary">
                        Email Verification Pending
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
                        Only verified email addresses receive new article notifications. Please
                        click the confirmation link sent to {incompleteUser.email}.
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

              <form
                onSubmit={handleCompleteProfile}
                noValidate
                className="rounded-2xl border border-gold/30 bg-surface p-6 shadow-card sm:p-8"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
                    <UserCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink-primary">
                      Reader Details &amp; Newsletter Consent
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      Your existing email verification status is preserved automatically.
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="onboarding-fullname"
                      className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                    >
                      Full Name
                    </label>
                    <input
                      id="onboarding-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="onboarding-email"
                        className="block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                      >
                        Email Address
                      </label>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                          incompleteUser.emailVerified
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                        }`}
                      >
                        {incompleteUser.emailVerified ? 'Verified' : 'Unverified'}
                      </span>
                    </div>
                    <input
                      id="onboarding-email"
                      type="email"
                      readOnly
                      value={incompleteUser.email}
                      className="w-full cursor-not-allowed rounded-xl border border-line bg-obsidian/70 px-4 py-3 text-sm text-ink-secondary"
                    />
                  </div>
                </div>

                {/* Explicit opt-in newsletter consent (only for accounts with no existing subscription record) */}
                {incompleteUser.hasSubscription ? (
                  <div className="mt-6 rounded-xl border border-line bg-navy/70 p-4 text-xs leading-relaxed text-ink-secondary">
                    <p className="font-semibold text-ink-primary">
                      Existing Newsletter Preference Detected
                    </p>
                    <p className="mt-1">
                      Your existing subscription status, consent history, and unsubscribe settings
                      will be preserved automatically. You can review or change them from your
                      Reader Dashboard after saving your name.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl border border-line bg-navy/70 p-4">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={onboardingConsent}
                        onChange={(e) => setOnboardingConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-line bg-obsidian accent-[#C49A54]"
                      />
                      <span className="text-xs leading-relaxed text-ink-secondary">
                        <span className="font-semibold text-ink-primary">
                          Yes, subscribe me to AJIT.dev Insights email notifications.
                        </span>{' '}
                        I explicitly consent to receive email announcements when new articles are
                        published. My email is never shared publicly and I can unsubscribe in one
                        click at any time.
                      </span>
                    </label>
                    <p className="mt-2.5 pl-7 font-mono text-[11px] text-ink-secondary">
                      Explicit consent is required. Leave unchecked to save your reader profile
                      without subscribing to emails.
                    </p>
                  </div>
                )}

                <div className="mt-6 flex flex-col justify-between gap-4 border-t border-line/70 pt-5 sm:flex-row sm:items-center">
                  <div className="inline-flex items-center gap-2 text-xs text-ink-secondary">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                    <span>Verified opt-in only · Existing permissions unchanged</span>
                  </div>

                  <button
                    type="submit"
                    disabled={completingProfile || fullName.trim().length < 2}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {completingProfile ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Saving Profile...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {!incompleteUser.hasSubscription && onboardingConsent
                            ? 'Complete Profile & Subscribe'
                            : 'Save Reader Profile'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </form>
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
                    disabled={
                      togglingSub || (!account.subscription.is_subscribed && !resubscribeConsent)
                    }
                    onClick={handleToggleSubscription}
                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      account.subscription.is_subscribed
                        ? 'border border-line bg-navy text-ink-primary hover:border-amber-400/60 hover:text-amber-200'
                        : 'bg-gold text-obsidian hover:bg-gold-light'
                    }`}
                  >
                    {togglingSub && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>
                      {account.subscription.is_subscribed
                        ? 'Unsubscribe'
                        : account.subscription.subscribed_at
                          ? 'Re-subscribe'
                          : 'Subscribe'}
                    </span>
                  </button>
                </div>

                {!account.subscription.is_subscribed && (
                  <div className="mt-4 rounded-xl border border-line bg-navy/70 p-3.5">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={resubscribeConsent}
                        onChange={(e) => setResubscribeConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-line bg-obsidian accent-[#C49A54]"
                      />
                      <span className="text-xs leading-relaxed text-ink-secondary">
                        I give fresh explicit consent to receive new AJIT.dev Insights email
                        notifications. I can unsubscribe in one click at any time.
                      </span>
                    </label>
                  </div>
                )}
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
          ) : notice ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-200"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              <div>
                <p className="font-display font-semibold text-ink-primary">
                  Unable to Load Reader Account
                </p>
                <p className="mt-1 text-xs leading-relaxed text-red-200/90">{notice.message}</p>
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}
