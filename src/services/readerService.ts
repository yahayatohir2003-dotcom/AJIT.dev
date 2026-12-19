import { supabase } from '../lib/supabase';
import type {
  AdminNewsletterOverview,
  NewsletterSubscription,
  ReaderAccountData,
  ReaderProfile,
  ReaderSessionState,
  TriggerNotificationResponse,
} from '../types/reader';
import {
  DuplicateReaderEmailError,
  completeReaderProfileWithClient,
  fetchReaderSessionStateWithClient,
  isDuplicateReaderEmailError,
  setReaderSubscriptionStatusWithClient,
} from './readerSyncCore';

export { DuplicateReaderEmailError, isDuplicateReaderEmailError };

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable reader accounts and subscriptions.'
    );
  }
  return supabase;
}

const getAppOrigin = () =>
  typeof window !== 'undefined' ? window.location.origin : '';

// ============================================================================
// Reader Authentication (strictly separate from admin_users)
// ============================================================================

export async function registerReader(params: {
  fullName: string;
  email: string;
  password: string;
  newsletterConsent: boolean;
}): Promise<{ needsEmailConfirmation: boolean; email: string }> {
  const client = requireSupabase();
  const cleanName = params.fullName.trim();
  const cleanEmail = params.email.trim().toLowerCase();

  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password: params.password,
    options: {
      emailRedirectTo: `${getAppOrigin()}/reader/account`,
      data: {
        full_name: cleanName,
        newsletter_consent: params.newsletterConsent,
        account_type: 'reader',
      },
    },
  });

  if (error) {
    if (isDuplicateReaderEmailError(error)) {
      throw new DuplicateReaderEmailError();
    }
    throw new Error(error.message || 'Unable to create reader account.');
  }

  // If Supabase has email confirmations enabled, session is null until verified.
  // If user already exists with identities empty, surface clear actionable message.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new DuplicateReaderEmailError();
  }

  // If session was created immediately (e.g. instant confirmation in dev),
  // complete profile via the insert-only, non-overwriting path.
  if (data.session && data.user) {
    await completeReaderProfile({
      fullName: cleanName,
      newsletterConsent: params.newsletterConsent,
    });
  }

  return {
    needsEmailConfirmation: !data.session,
    email: cleanEmail,
  };
}

export async function signInReader(email: string, password: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    throw new Error(error.message || 'Invalid email or password.');
  }
}

export async function signOutReader(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function resendVerificationEmail(email: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: `${getAppOrigin()}/reader/account`,
    },
  });

  if (error) {
    throw new Error(error.message || 'Unable to resend verification email right now.');
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    {
      redirectTo: `${getAppOrigin()}/reader/reset-password`,
    }
  );

  if (error) {
    throw new Error(error.message || 'Unable to send password reset email.');
  }
}

export async function updateReaderPassword(newPassword: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(error.message || 'Unable to update password.');
  }
}

// ============================================================================
// Reader Profile & Newsletter Subscription Management
// ============================================================================

export async function fetchReaderSessionState(options?: {
  throwOnSchemaError?: boolean;
}): Promise<ReaderSessionState> {
  return fetchReaderSessionStateWithClient(supabase, options);
}

export async function completeReaderProfile(params: {
  fullName: string;
  newsletterConsent: boolean;
}): Promise<ReaderAccountData> {
  return completeReaderProfileWithClient(requireSupabase(), params);
}

export async function updateReaderFullName(
  userId: string,
  fullName: string
): Promise<ReaderProfile> {
  const client = requireSupabase();
  const cleanName = fullName.trim();
  if (cleanName.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }

  const { data, error } = await client
    .from('reader_profiles')
    .update({ full_name: cleanName })
    .eq('id', userId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Unable to update your display name.');
  }

  await client.auth.updateUser({ data: { full_name: cleanName } }).catch(() => {});
  return data as ReaderProfile;
}

export async function setReaderSubscriptionStatus(
  userId: string,
  subscribe: boolean,
  options?: { explicitConsent?: boolean }
): Promise<NewsletterSubscription> {
  return setReaderSubscriptionStatusWithClient(requireSupabase(), userId, subscribe, options);
}

export async function unsubscribeByToken(
  token: string
): Promise<{ ok: boolean; alreadyUnsubscribed: boolean; reason?: string }> {
  const client = requireSupabase();
  const trimmed = token.trim();
  if (!/^[0-9a-f-]{36}$/i.test(trimmed)) {
    return { ok: false, alreadyUnsubscribed: false, reason: 'invalid_token' };
  }

  const { data, error } = await client.rpc('unsubscribe_by_token', {
    p_token: trimmed,
  });

  if (error) {
    throw new Error(error.message || 'Unable to process unsubscribe request.');
  }

  const result = (data ?? {}) as {
    ok?: boolean;
    already_unsubscribed?: boolean;
    reason?: string;
  };

  return {
    ok: Boolean(result.ok),
    alreadyUnsubscribed: Boolean(result.already_unsubscribed),
    reason: result.reason,
  };
}

// ============================================================================
// Admin Newsletter Overview & Server-Side Article Notification Trigger
// ============================================================================

export async function fetchAdminNewsletterOverview(): Promise<AdminNewsletterOverview> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_admin_newsletter_overview');

  if (error) {
    throw new Error(error.message || 'Unable to load newsletter overview.');
  }

  return data as AdminNewsletterOverview;
}

/**
 * Pure helper to determine whether an article save/publish action should trigger
 * subscriber email notifications.
 * - Never notifies on draft saves.
 * - Never re-notifies when editing an already published article.
 * - Triggers ONLY on transition into the published state.
 */
export function shouldTriggerPublishNotification(
  previousStatus: 'draft' | 'published' | null,
  nextStatus: 'draft' | 'published'
): boolean {
  return nextStatus === 'published' && previousStatus !== 'published';
}

export async function triggerArticleNotification(
  articleId: string,
  retryFailedOnly = false
): Promise<TriggerNotificationResponse> {
  const client = requireSupabase();
  try {
    const { data, error } = await client.functions.invoke('notify-new-article', {
      body: {
        articleId,
        retryFailedOnly,
      },
    });

    if (error) {
      return {
        ok: false,
        configured: false,
        message:
          error.message ||
          'Notification Edge Function is unavailable or not yet deployed. Your article is published, but subscriber emails were NOT sent.',
      };
    }

    return (
      (data as TriggerNotificationResponse) ?? {
        ok: false,
        message: 'Unexpected response from notification service.',
      }
    );
  } catch (err: unknown) {
    return {
      ok: false,
      configured: false,
      message:
        err instanceof Error
          ? `Notification service unreachable (${err.message}). Your article is published, but subscriber emails were NOT sent.`
          : 'Notification Edge Function is not yet deployed. Your article is published, but subscriber emails were NOT sent.',
    };
  }
}
