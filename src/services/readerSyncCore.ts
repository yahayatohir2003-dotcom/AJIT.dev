import type {
  NewsletterSubscription,
  ReaderAccountData,
  ReaderProfile,
  ReaderSessionState,
} from '../types/reader.ts';

export class DuplicateReaderEmailError extends Error {
  readonly code = 'DUPLICATE_READER_EMAIL';

  constructor(
    message = 'An account with this email already exists. Sign in with your existing account to manage or complete your reader profile, or reset your password.'
  ) {
    super(message);
    this.name = 'DuplicateReaderEmailError';
  }
}

export function isDuplicateReaderEmailError(err: unknown): boolean {
  if (err instanceof DuplicateReaderEmailError) return true;
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('already registered') ||
    msg.includes('already exists') ||
    msg.includes('user already') ||
    msg.includes('email already')
  );
}

interface AuthUserLike {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

interface QueryResult<T> {
  data: T | null;
  error: { message?: string; code?: string } | null;
}

export interface ReaderSyncClient {
  auth: {
    getUser: () => Promise<{ data: { user: AuthUserLike | null }; error: unknown }>;
    updateUser: (attrs: { data?: Record<string, unknown> }) => Promise<unknown>;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from: (table: string) => any;
}

/**
 * Inspects the active Supabase Auth session and distinguishes between:
 *  - signed_out: no authenticated user
 *  - incomplete_profile: authenticated auth.users account missing reader_profiles
 *    and/or newsletter_subscriptions
 *  - ready: authenticated user with both reader_profiles and newsletter_subscriptions
 *
 * Email verification is derived exclusively from auth.users.email_confirmed_at.
 * Never auto-creates or auto-subscribes records.
 */
export async function fetchReaderSessionStateWithClient(
  client: ReaderSyncClient | null,
  options?: { throwOnSchemaError?: boolean }
): Promise<ReaderSessionState> {
  if (!client) return { status: 'signed_out' };

  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error || !user || !user.email) {
    return { status: 'signed_out' };
  }

  const [profileRes, subRes] = (await Promise.all([
    client.from('reader_profiles').select('*').eq('id', user.id).maybeSingle(),
    client.from('newsletter_subscriptions').select('*').eq('user_id', user.id).maybeSingle(),
  ])) as [QueryResult<ReaderProfile>, QueryResult<NewsletterSubscription>];

  if (profileRes.error || subRes.error) {
    if (options?.throwOnSchemaError) {
      throw new Error(
        profileRes.error?.message ||
          subRes.error?.message ||
          'Unable to load reader membership tables.'
      );
    }
    return { status: 'signed_out' };
  }

  const profile = profileRes.data;
  const subscription = subRes.data;
  const emailVerified = Boolean(user.email_confirmed_at);

  if (profile && subscription) {
    return {
      status: 'ready',
      account: {
        userId: user.id,
        email: user.email,
        emailVerified,
        profile,
        subscription,
      },
    };
  }

  const metaName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : '';
  const suggestedName =
    (profile?.full_name && profile.full_name.trim()) ||
    (metaName.length >= 2 ? metaName : '');

  return {
    status: 'incomplete_profile',
    user: {
      userId: user.id,
      email: user.email,
      emailVerified,
      suggestedName,
      hasProfile: Boolean(profile),
      hasSubscription: Boolean(subscription),
    },
  };
}

/**
 * Completes reader_profiles and (only if missing) newsletter_subscriptions for an
 * ALREADY authenticated Supabase user:
 *  - Never creates a duplicate auth account.
 *  - Never overwrites an existing newsletter_subscriptions row (preserves
 *    is_subscribed, consent history, timestamps, and unsubscribe_token).
 *  - Uses insert-only behavior for genuinely new subscription rows.
 *  - Derives emailVerified exclusively from auth.users.email_confirmed_at.
 *  - Never subscribes unless explicit newsletterConsent is true.
 */
export async function completeReaderProfileWithClient(
  client: ReaderSyncClient,
  params: {
    fullName: string;
    newsletterConsent: boolean;
  }
): Promise<ReaderAccountData> {
  const cleanName = params.fullName.trim();
  if (cleanName.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }

  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();

  if (authError || !user || !user.email) {
    throw new Error('Please sign in to complete your reader profile.');
  }

  const cleanEmail = user.email.trim().toLowerCase();

  const { data: profile, error: profileErr } = (await client
    .from('reader_profiles')
    .upsert(
      {
        id: user.id,
        full_name: cleanName,
        email: cleanEmail,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single()) as QueryResult<ReaderProfile>;

  if (profileErr || !profile) {
    throw new Error(profileErr?.message || 'Unable to save your reader profile.');
  }

  // Check for an existing subscription row first so we NEVER overwrite an
  // existing reader's unsubscribe status, consent history, timestamps, or token.
  const { data: existingSub, error: existingSubErr } = (await client
    .from('newsletter_subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()) as QueryResult<NewsletterSubscription>;

  if (existingSubErr) {
    throw new Error(existingSubErr.message || 'Unable to inspect your newsletter preferences.');
  }

  let subscription: NewsletterSubscription | null = existingSub;

  if (!subscription) {
    const now = new Date().toISOString();
    const consent = Boolean(params.newsletterConsent);

    const { data: insertedSub, error: subErr } = (await client
      .from('newsletter_subscriptions')
      .insert({
        user_id: user.id,
        email: cleanEmail,
        is_subscribed: consent,
        consent_given: consent,
        consent_given_at: consent ? now : null,
        subscribed_at: consent ? now : null,
        unsubscribed_at: consent ? null : now,
      })
      .select('*')
      .single()) as QueryResult<NewsletterSubscription>;

    if (subErr?.code === '23505') {
      // Another request/trigger created the row concurrently — fetch and preserve it untouched.
      const { data: raceSub, error: raceErr } = (await client
        .from('newsletter_subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .single()) as QueryResult<NewsletterSubscription>;

      if (raceErr || !raceSub) {
        throw new Error(raceErr?.message || 'Unable to load your newsletter preferences.');
      }
      subscription = raceSub;
    } else if (subErr || !insertedSub) {
      if (
        subErr?.message?.toLowerCase().includes('consent_given_at') &&
        subErr.message.toLowerCase().includes('not-null')
      ) {
        throw new Error(
          'Database migration required: please apply supabase/migrations/20261219_reader_sync_fix.sql in Supabase SQL Editor.'
        );
      }
      throw new Error(subErr?.message || 'Unable to save your newsletter preferences.');
    } else {
      subscription = insertedSub;
    }
  }

  await client.auth.updateUser({ data: { full_name: cleanName } }).catch(() => {});

  return {
    userId: user.id,
    email: user.email,
    emailVerified: Boolean(user.email_confirmed_at),
    profile,
    subscription,
  };
}

/**
 * Updates subscription preference for an authenticated reader.
 * - Verifies via client.auth.getUser() that the active authenticated user matches
 *   the supplied userId (defense-in-depth alongside PostgreSQL RLS).
 * - Subscribing or re-subscribing strictly requires explicitConsent === true.
 * - Unsubscribing withdraws active consent_given while the DB trigger preserves
 *   historical consent_given_at, subscribed_at, and unsubscribe_token.
 */
export async function setReaderSubscriptionStatusWithClient(
  client: ReaderSyncClient,
  userId: string,
  subscribe: boolean,
  options?: { explicitConsent?: boolean }
): Promise<NewsletterSubscription> {
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to update your subscription preferences.');
  }

  if (user.id !== userId) {
    throw new Error('Forbidden: you can only update your own subscription preferences.');
  }

  if (subscribe && options?.explicitConsent !== true) {
    throw new Error('Explicit newsletter consent is required to subscribe.');
  }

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
        consent_given: false,
        unsubscribed_at: now,
      };

  const { data, error } = (await client
    .from('newsletter_subscriptions')
    .update(updatePayload)
    .eq('user_id', user.id)
    .select('*')
    .single()) as QueryResult<NewsletterSubscription>;

  if (error || !data) {
    throw new Error(error?.message || 'Unable to update subscription preferences.');
  }

  return data;
}
