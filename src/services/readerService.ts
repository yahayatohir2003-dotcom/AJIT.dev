import { supabase } from '../lib/supabase';
import type {
  AdminNewsletterOverview,
  NewsletterSubscription,
  ReaderAccountData,
  ReaderProfile,
  TriggerNotificationResponse,
} from '../types/reader';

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
    throw new Error(error.message || 'Unable to create reader account.');
  }

  // If Supabase has email confirmations enabled, session is null until verified.
  // If user already exists with identities empty, surface clear message.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error(
      'An account with this email already exists. Please sign in or reset your password.'
    );
  }

  // If session was created immediately (e.g. instant confirmation in dev), ensure profile exists
  if (data.session && data.user) {
    await ensureReaderRecords(data.user.id, cleanName, cleanEmail, params.newsletterConsent);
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

async function ensureReaderRecords(
  userId: string,
  fallbackName: string,
  email: string,
  defaultSubscribed: boolean
): Promise<{ profile: ReaderProfile; subscription: NewsletterSubscription }> {
  const client = requireSupabase();

  let { data: profile } = await client
    .from('reader_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (!profile) {
    const safeName = fallbackName.trim().length >= 2 ? fallbackName.trim() : 'AJIT Reader';
    const { data: insertedProfile, error: profileErr } = await client
      .from('reader_profiles')
      .upsert(
        {
          id: userId,
          full_name: safeName,
          email: email.toLowerCase(),
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (profileErr || !insertedProfile) {
      throw new Error(profileErr?.message || 'Unable to initialize reader profile.');
    }
    profile = insertedProfile;
  }

  let { data: subscription } = await client
    .from('newsletter_subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (!subscription) {
    const { data: insertedSub, error: subErr } = await client
      .from('newsletter_subscriptions')
      .upsert(
        {
          user_id: userId,
          email: email.toLowerCase(),
          is_subscribed: defaultSubscribed,
          consent_given: defaultSubscribed,
          consent_given_at: defaultSubscribed ? new Date().toISOString() : null,
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (subErr || !insertedSub) {
      throw new Error(subErr?.message || 'Unable to initialize subscription record.');
    }
    subscription = insertedSub;
  }

  return {
    profile: profile as ReaderProfile,
    subscription: subscription as NewsletterSubscription,
  };
}

export async function fetchCurrentReaderAccount(options?: {
  autoCreate?: boolean;
}): Promise<ReaderAccountData | null> {
  if (!supabase) return null;

  const autoCreate = options?.autoCreate ?? false;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  if (!autoCreate) {
    const { data: profile, error: profileErr } = await supabase
      .from('reader_profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profileErr || !profile) {
      return null;
    }

    const { data: subscription, error: subErr } = await supabase
      .from('newsletter_subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (subErr || !subscription) {
      return null;
    }

    return {
      userId: user.id,
      email: user.email,
      emailVerified: Boolean(user.email_confirmed_at) || Boolean(subscription.email_verified),
      profile: profile as ReaderProfile,
      subscription: subscription as NewsletterSubscription,
    };
  }

  const metaName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name
      : user.email.split('@')[0];
  const metaConsent = Boolean(user.user_metadata?.newsletter_consent);

  const { profile, subscription } = await ensureReaderRecords(
    user.id,
    metaName,
    user.email,
    metaConsent
  );

  return {
    userId: user.id,
    email: user.email,
    emailVerified: Boolean(user.email_confirmed_at) || subscription.email_verified,
    profile,
    subscription,
  };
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
  subscribe: boolean
): Promise<NewsletterSubscription> {
  const client = requireSupabase();
  const now = new Date().toISOString();

  const updatePayload = subscribe
    ? {
        is_subscribed: true,
        consent_given: true,
        consent_given_at: now,
        subscribed_at: now,
        unsubscribed_at: null,
      }
    : {
        is_subscribed: false,
        unsubscribed_at: now,
      };

  const { data, error } = await client
    .from('newsletter_subscriptions')
    .update(updatePayload)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Unable to update subscription preferences.');
  }

  return data as NewsletterSubscription;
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
