import assert from 'node:assert/strict';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

import {
  DuplicateReaderEmailError,
  completeReaderProfileWithClient,
  fetchReaderSessionStateWithClient,
  isDuplicateReaderEmailError,
  setReaderSubscriptionStatusWithClient,
} from '../src/services/readerSyncCore.ts';

/**
 * In-memory Supabase harness mirroring:
 *  - RLS policies (auth.uid() = id on reader_profiles, auth.uid() = user_id on newsletter_subscriptions)
 *  - public.enforce_reader_profile_integrity()
 *  - public.enforce_subscription_integrity() (from 20261219_reader_sync_fix.sql)
 *  - public.unsubscribe_by_token()
 */
function createMockSupabaseEnv(initial = {}) {
  let clockMs = Date.parse('2026-12-19T10:00:00.000Z');
  const nextNow = () => {
    clockMs += 1000;
    return new Date(clockMs).toISOString();
  };

  const authUsers = new Map();
  for (const u of initial.authUsers ?? []) {
    authUsers.set(u.id, { ...u });
  }

  const readerProfiles = new Map();
  for (const p of initial.readerProfiles ?? []) {
    readerProfiles.set(p.id, { ...p });
  }

  const subscriptions = new Map();
  for (const s of initial.subscriptions ?? []) {
    subscriptions.set(s.user_id, { ...s });
  }

  let currentUserId = initial.currentUserId ?? null;
  let simulateInsertRaceForUserId = null;
  let updateCallCount = 0;

  function simulateHandleNewAuthReader(authUser) {
    const rawMeta = authUser.raw_user_meta_data ?? {};
    const fullName =
      typeof rawMeta.full_name === 'string' ? rawMeta.full_name.trim() : '';
    const email = typeof authUser.email === 'string' ? authUser.email.trim() : '';
    if (!fullName || fullName.length < 2 || !email) {
      return { skipped: true };
    }

    const rawConsentVal = rawMeta.newsletter_consent;
    const rawConsentStr =
      rawConsentVal === null || rawConsentVal === undefined
        ? ''
        : typeof rawConsentVal === 'object'
          ? JSON.stringify(rawConsentVal)
          : String(rawConsentVal);
    const consent = rawConsentStr.trim().toLowerCase() === 'true';

    authUsers.set(authUser.id, { ...authUser });
    const now = nextNow();
    readerProfiles.set(authUser.id, {
      id: authUser.id,
      full_name: fullName,
      email: email.toLowerCase(),
      created_at: now,
      updated_at: now,
    });

    if (!subscriptions.has(authUser.id)) {
      const res = enforceSubscriptionIntegrity('INSERT', null, {
        user_id: authUser.id,
        email: email.toLowerCase(),
        is_subscribed: consent,
        consent_given: consent,
        consent_given_at: consent ? now : null,
        email_verified: Boolean(authUser.email_confirmed_at),
        subscribed_at: consent ? now : null,
        unsubscribed_at: consent ? null : now,
      });
      if (res.error) throw new Error(res.error.message);
      subscriptions.set(authUser.id, res.data);
    }

    return {
      skipped: false,
      profile: readerProfiles.get(authUser.id),
      subscription: subscriptions.get(authUser.id),
    };
  }

  function enforceSubscriptionIntegrity(op, oldRow, newRow) {
    const out = { ...newRow };
    const authUser = authUsers.get(op === 'UPDATE' ? oldRow.user_id : out.user_id);

    if (op === 'UPDATE') {
      out.id = oldRow.id;
      out.user_id = oldRow.user_id;
      out.unsubscribe_token = oldRow.unsubscribe_token;
      out.created_at = oldRow.created_at;
    }

    out.email_verified = Boolean(authUser?.email_confirmed_at);
    if (authUser?.email) {
      out.email = authUser.email.trim().toLowerCase();
    }

    out.consent_given = Boolean(out.consent_given);
    out.is_subscribed = Boolean(out.is_subscribed);

    if (op === 'INSERT') {
      if (out.is_subscribed) {
        if (!out.consent_given) {
          return { error: { code: '23514', message: 'Explicit newsletter consent is required to subscribe.' } };
        }
        const t = nextNow();
        out.consent_given_at = t;
        out.subscribed_at = t;
        out.unsubscribed_at = null;
      } else {
        out.consent_given_at = out.consent_given ? out.consent_given_at ?? nextNow() : null;
        out.subscribed_at = null;
        out.unsubscribed_at = out.unsubscribed_at ?? nextNow();
      }
      out.id = out.id ?? randomUUID();
      out.unsubscribe_token = out.unsubscribe_token ?? randomUUID();
      const created = nextNow();
      out.created_at = out.created_at ?? created;
      out.updated_at = created;
      return { data: out };
    }

    // UPDATE transitions
    if (!oldRow.is_subscribed && out.is_subscribed) {
      if (!out.consent_given) {
        return { error: { code: '23514', message: 'Explicit newsletter consent is required to subscribe.' } };
      }
      if (
        oldRow.consent_given === true &&
        (out.consent_given_at == null || out.consent_given_at === oldRow.consent_given_at)
      ) {
        return { error: { code: '23514', message: 'Updated newsletter consent is required to re-subscribe.' } };
      }
      const t = nextNow();
      out.consent_given = true;
      out.consent_given_at = t;
      out.subscribed_at = t;
      out.unsubscribed_at = null;
    } else if (oldRow.is_subscribed && !out.is_subscribed) {
      out.is_subscribed = false;
      out.consent_given = false;
      out.consent_given_at = oldRow.consent_given_at;
      out.subscribed_at = oldRow.subscribed_at;
      out.unsubscribed_at = nextNow();
    } else if (oldRow.is_subscribed && out.is_subscribed) {
      if (!out.consent_given) {
        return { error: { code: '23514', message: 'Explicit newsletter consent is required while subscribed.' } };
      }
      out.consent_given_at = oldRow.consent_given_at ?? nextNow();
      out.subscribed_at = oldRow.subscribed_at ?? nextNow();
      out.unsubscribed_at = null;
    } else {
      out.consent_given = oldRow.consent_given;
      out.consent_given_at = oldRow.consent_given_at;
      out.subscribed_at = oldRow.subscribed_at;
      out.unsubscribed_at = oldRow.unsubscribed_at ?? nextNow();
    }

    out.updated_at = nextNow();
    return { data: out };
  }

  function makeTableApi(table) {
    return {
      select() {
        return {
          eq(col, val) {
            const resolve = () => {
              if (!currentUserId) return { data: null, error: null };
              if (table === 'reader_profiles') {
                const row = col === 'id' ? readerProfiles.get(val) : null;
                if (!row || row.id !== currentUserId) return { data: null, error: null };
                return { data: { ...row }, error: null };
              }
              if (table === 'newsletter_subscriptions') {
                const row = col === 'user_id' ? subscriptions.get(val) : null;
                if (!row || row.user_id !== currentUserId) return { data: null, error: null };
                return { data: { ...row }, error: null };
              }
              return { data: null, error: { message: `Unknown table ${table}` } };
            };
            return {
              maybeSingle: async () => resolve(),
              single: async () => {
                const r = resolve();
                if (!r.data) return { data: null, error: { code: 'PGRST116', message: 'No rows found' } };
                return r;
              },
            };
          },
        };
      },

      upsert(payload) {
        return {
          select() {
            return {
              single: async () => {
                if (table !== 'reader_profiles') {
                  return { data: null, error: { message: 'Unexpected upsert table' } };
                }
                if (payload.id !== currentUserId) {
                  return { data: null, error: { code: '42501', message: 'RLS violation' } };
                }
                const authUser = authUsers.get(payload.id);
                const existing = readerProfiles.get(payload.id);
                const now = nextNow();
                const row = {
                  id: payload.id,
                  full_name: payload.full_name.trim(),
                  email: (authUser?.email ?? payload.email).trim().toLowerCase(),
                  created_at: existing?.created_at ?? now,
                  updated_at: now,
                };
                readerProfiles.set(row.id, row);
                return { data: { ...row }, error: null };
              },
            };
          },
        };
      },

      insert(payload) {
        return {
          select() {
            return {
              single: async () => {
                if (table !== 'newsletter_subscriptions') {
                  return { data: null, error: { message: 'Unexpected insert table' } };
                }
                if (payload.user_id !== currentUserId) {
                  return { data: null, error: { code: '42501', message: 'RLS violation' } };
                }
                if (simulateInsertRaceForUserId === payload.user_id) {
                  simulateInsertRaceForUserId = null;
                  const raced = {
                    id: randomUUID(),
                    user_id: payload.user_id,
                    email: payload.email,
                    is_subscribed: false,
                    consent_given: false,
                    consent_given_at: '2026-12-10T00:00:00.000Z',
                    email_verified: true,
                    subscribed_at: '2026-12-10T00:00:00.000Z',
                    unsubscribed_at: '2026-12-11T00:00:00.000Z',
                    unsubscribe_token: '11111111-1111-4111-8111-111111111111',
                    created_at: '2026-12-10T00:00:00.000Z',
                    updated_at: '2026-12-11T00:00:00.000Z',
                  };
                  subscriptions.set(payload.user_id, raced);
                  return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
                }
                if (subscriptions.has(payload.user_id)) {
                  return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
                }
                const res = enforceSubscriptionIntegrity('INSERT', null, payload);
                if (res.error) return { data: null, error: res.error };
                subscriptions.set(res.data.user_id, res.data);
                return { data: { ...res.data }, error: null };
              },
            };
          },
        };
      },

      update(patch) {
        updateCallCount += 1;
        return {
          eq(col, val) {
            return {
              select() {
                return {
                  single: async () => {
                    if (table !== 'newsletter_subscriptions' || col !== 'user_id') {
                      return { data: null, error: { message: 'Unexpected update' } };
                    }
                    const oldRow = subscriptions.get(val);
                    if (!oldRow || oldRow.user_id !== currentUserId) {
                      return { data: null, error: { code: '42501', message: 'RLS violation or row not found' } };
                    }
                    const res = enforceSubscriptionIntegrity('UPDATE', oldRow, { ...oldRow, ...patch });
                    if (res.error) return { data: null, error: res.error };
                    subscriptions.set(val, res.data);
                    return { data: { ...res.data }, error: null };
                  },
                };
              },
            };
          },
        };
      },
    };
  }

  const client = {
    auth: {
      async getUser() {
        if (!currentUserId || !authUsers.has(currentUserId)) {
          return { data: { user: null }, error: null };
        }
        return { data: { user: { ...authUsers.get(currentUserId) } }, error: null };
      },
      async updateUser({ data }) {
        if (currentUserId && authUsers.has(currentUserId) && data) {
          const u = authUsers.get(currentUserId);
          u.user_metadata = { ...(u.user_metadata ?? {}), ...data };
        }
        return { data: {}, error: null };
      },
    },
    from: makeTableApi,
  };

  function unsubscribeByToken(token) {
    for (const [uid, row] of subscriptions.entries()) {
      if (row.unsubscribe_token === token) {
        const res = enforceSubscriptionIntegrity('UPDATE', row, {
          ...row,
          is_subscribed: false,
          unsubscribed_at: nextNow(),
        });
        if (res.error) throw new Error(res.error.message);
        subscriptions.set(uid, res.data);
        return res.data;
      }
    }
    throw new Error('Invalid token');
  }

  function simulateEmailSyncTrigger(userId) {
    const row = subscriptions.get(userId);
    if (!row) return null;
    const authUser = authUsers.get(userId);
    const res = enforceSubscriptionIntegrity('UPDATE', row, {
      ...row,
      email: authUser.email,
      email_verified: Boolean(authUser.email_confirmed_at),
    });
    if (res.error) throw new Error(res.error.message);
    subscriptions.set(userId, res.data);
    return res.data;
  }

  return {
    client,
    authUsers,
    readerProfiles,
    subscriptions,
    getUpdateCallCount: () => updateCallCount,
    setCurrentUserId: (id) => {
      currentUserId = id;
    },
    setSimulateInsertRace: (id) => {
      simulateInsertRaceForUserId = id;
    },
    simulateHandleNewAuthReader,
    unsubscribeByToken,
    simulateEmailSyncTrigger,
  };
}

// ============================================================================
// 1. Existing unsubscribed user: status, consent history, timestamps, token preserved
// ============================================================================
test('existing unsubscribed user with missing profile never has unsubscribe status or consent history overwritten', async () => {
  const userId = 'u-unsub-1';
  const originalToken = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const originalConsentAt = '2026-12-01T10:00:00.000Z';
  const originalSubscribedAt = '2026-12-01T10:00:00.000Z';
  const originalUnsubscribedAt = '2026-12-05T15:30:00.000Z';

  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [
      { id: userId, email: 'unsub@example.com', email_confirmed_at: '2026-12-01T09:59:00.000Z' },
    ],
    subscriptions: [
      {
        id: 'sub-1',
        user_id: userId,
        email: 'unsub@example.com',
        is_subscribed: false,
        consent_given: false,
        consent_given_at: originalConsentAt,
        email_verified: true,
        subscribed_at: originalSubscribedAt,
        unsubscribed_at: originalUnsubscribedAt,
        unsubscribe_token: originalToken,
        created_at: originalConsentAt,
        updated_at: originalUnsubscribedAt,
      },
    ],
  });

  const state = await fetchReaderSessionStateWithClient(env.client);
  assert.equal(state.status, 'incomplete_profile');
  assert.equal(state.user.hasProfile, false);
  assert.equal(state.user.hasSubscription, true);

  // Even if caller passes newsletterConsent: true, existing subscription MUST NOT be overwritten
  const completed = await completeReaderProfileWithClient(env.client, {
    fullName: 'Returning Unsubscribed Reader',
    newsletterConsent: true,
  });

  assert.equal(completed.profile.full_name, 'Returning Unsubscribed Reader');
  assert.equal(completed.subscription.is_subscribed, false);
  assert.equal(completed.subscription.consent_given, false);
  assert.equal(completed.subscription.consent_given_at, originalConsentAt);
  assert.equal(completed.subscription.subscribed_at, originalSubscribedAt);
  assert.equal(completed.subscription.unsubscribed_at, originalUnsubscribedAt);
  assert.equal(completed.subscription.unsubscribe_token, originalToken);

  // Auth email-sync update must also preserve all unsubscribed history
  const synced = env.simulateEmailSyncTrigger(userId);
  assert.equal(synced.is_subscribed, false);
  assert.equal(synced.consent_given_at, originalConsentAt);
  assert.equal(synced.subscribed_at, originalSubscribedAt);
  assert.equal(synced.unsubscribed_at, originalUnsubscribedAt);
  assert.equal(synced.unsubscribe_token, originalToken);
});

// ============================================================================
// 2. Existing subscribed user: subscription, consent history, timestamps, token preserved
// ============================================================================
test('existing subscribed user with missing profile never has active subscription overwritten', async () => {
  const userId = 'u-sub-1';
  const originalToken = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const originalConsentAt = '2026-12-02T12:00:00.000Z';

  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [
      { id: userId, email: 'active@example.com', email_confirmed_at: '2026-12-02T11:55:00.000Z' },
    ],
    subscriptions: [
      {
        id: 'sub-2',
        user_id: userId,
        email: 'active@example.com',
        is_subscribed: true,
        consent_given: true,
        consent_given_at: originalConsentAt,
        email_verified: true,
        subscribed_at: originalConsentAt,
        unsubscribed_at: null,
        unsubscribe_token: originalToken,
        created_at: originalConsentAt,
        updated_at: originalConsentAt,
      },
    ],
  });

  // Even with newsletterConsent: false, existing active subscriber stays subscribed untouched
  const completed = await completeReaderProfileWithClient(env.client, {
    fullName: 'Existing Active Reader',
    newsletterConsent: false,
  });

  assert.equal(completed.subscription.is_subscribed, true);
  assert.equal(completed.subscription.consent_given, true);
  assert.equal(completed.subscription.consent_given_at, originalConsentAt);
  assert.equal(completed.subscription.subscribed_at, originalConsentAt);
  assert.equal(completed.subscription.unsubscribed_at, null);
  assert.equal(completed.subscription.unsubscribe_token, originalToken);
});

// ============================================================================
// 3. Incomplete profile (existing verified auth user without reader rows)
// ============================================================================
test('incomplete profile completes cleanly without silent opt-in when consent is unchecked', async () => {
  const userId = 'u-existing-auth-1';
  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [
      { id: userId, email: 'owner@example.com', email_confirmed_at: '2026-12-01T08:00:00.000Z' },
    ],
  });

  const before = await fetchReaderSessionStateWithClient(env.client);
  assert.equal(before.status, 'incomplete_profile');
  assert.equal(before.user.emailVerified, true);
  assert.equal(before.user.hasProfile, false);
  assert.equal(before.user.hasSubscription, false);

  const completed = await completeReaderProfileWithClient(env.client, {
    fullName: 'Muhammad Tohir',
    newsletterConsent: false,
  });

  assert.equal(completed.emailVerified, true);
  assert.equal(completed.profile.full_name, 'Muhammad Tohir');
  assert.equal(completed.subscription.is_subscribed, false);
  assert.equal(completed.subscription.consent_given, false);
  assert.equal(completed.subscription.consent_given_at, null);
  assert.equal(completed.subscription.subscribed_at, null);
  assert.ok(completed.subscription.unsubscribed_at);
  assert.equal(completed.subscription.email_verified, true);
});

test('incomplete profile with explicit consent subscribes and preserves email verification', async () => {
  const userId = 'u-existing-auth-2';
  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [
      { id: userId, email: 'verified@example.com', email_confirmed_at: '2026-12-01T08:00:00.000Z' },
    ],
  });

  const completed = await completeReaderProfileWithClient(env.client, {
    fullName: 'Muhammad Tohir',
    newsletterConsent: true,
  });

  assert.equal(completed.emailVerified, true);
  assert.equal(completed.subscription.is_subscribed, true);
  assert.equal(completed.subscription.consent_given, true);
  assert.ok(completed.subscription.consent_given_at);
  assert.ok(completed.subscription.subscribed_at);
  assert.equal(completed.subscription.unsubscribed_at, null);
  assert.equal(completed.subscription.email_verified, true);
});

test('concurrent insert race (23505) returns existing subscription without overwriting it', async () => {
  const userId = 'u-race-1';
  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [
      { id: userId, email: 'race@example.com', email_confirmed_at: '2026-12-01T08:00:00.000Z' },
    ],
  });
  env.setSimulateInsertRace(userId);

  const completed = await completeReaderProfileWithClient(env.client, {
    fullName: 'Race Reader',
    newsletterConsent: true,
  });

  assert.equal(completed.subscription.is_subscribed, false);
  assert.equal(completed.subscription.unsubscribe_token, '11111111-1111-4111-8111-111111111111');
});

// ============================================================================
// 4. Fresh consent & explicit re-subscription after unsubscribe
// ============================================================================
test('fresh consent is mandatory for subscribing and re-subscribing; historical consent is rejected', async () => {
  const userId = 'u-resub-1';
  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [
      { id: userId, email: 'reader@example.com', email_confirmed_at: '2026-12-01T08:00:00.000Z' },
    ],
  });

  const initial = await completeReaderProfileWithClient(env.client, {
    fullName: 'Test Reader',
    newsletterConsent: true,
  });
  const token = initial.subscription.unsubscribe_token;
  const firstConsentAt = initial.subscription.consent_given_at;

  // Unsubscribe via one-click token
  const unsubbed = env.unsubscribeByToken(token);
  assert.equal(unsubbed.is_subscribed, false);
  assert.equal(unsubbed.consent_given, false);
  assert.equal(unsubbed.consent_given_at, firstConsentAt); // historical timestamp preserved
  assert.equal(unsubbed.unsubscribe_token, token);

  // Service refuses subscription without explicitConsent: true
  await assert.rejects(
    () => setReaderSubscriptionStatusWithClient(env.client, userId, true),
    /Explicit newsletter consent is required/
  );

  // Direct DB UPDATE trying to flip is_subscribed = true without fresh consent_given fails trigger
  const rawBypass = await env.client
    .from('newsletter_subscriptions')
    .update({ is_subscribed: true })
    .eq('user_id', userId)
    .select('*')
    .single();
  assert.ok(rawBypass.error);
  assert.equal(rawBypass.error.code, '23514');

  // Explicit re-subscription succeeds with fresh consent timestamp and preserves token
  const resubbed = await setReaderSubscriptionStatusWithClient(env.client, userId, true, {
    explicitConsent: true,
  });
  assert.equal(resubbed.is_subscribed, true);
  assert.equal(resubbed.consent_given, true);
  assert.notEqual(resubbed.consent_given_at, firstConsentAt);
  assert.equal(resubbed.unsubscribed_at, null);
  assert.equal(resubbed.unsubscribe_token, token);
});

test('legacy pre-migration unsubscribed row (consent_given=true) still requires fresh consent to re-subscribe', async () => {
  const userId = 'u-legacy-1';
  const legacyToken = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const legacyConsentAt = '2026-12-03T10:00:00.000Z';

  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [
      { id: userId, email: 'legacy@example.com', email_confirmed_at: '2026-12-03T09:00:00.000Z' },
    ],
    subscriptions: [
      {
        id: 'sub-legacy',
        user_id: userId,
        email: 'legacy@example.com',
        is_subscribed: false,
        consent_given: true, // pre-migration unsubscribed state
        consent_given_at: legacyConsentAt,
        email_verified: true,
        subscribed_at: legacyConsentAt,
        unsubscribed_at: '2026-12-04T10:00:00.000Z',
        unsubscribe_token: legacyToken,
        created_at: legacyConsentAt,
        updated_at: '2026-12-04T10:00:00.000Z',
      },
    ],
  });

  // Naive UPDATE { is_subscribed: true } without fresh consent_given_at MUST fail
  const staleResub = await env.client
    .from('newsletter_subscriptions')
    .update({ is_subscribed: true })
    .eq('user_id', userId)
    .select('*')
    .single();
  assert.ok(staleResub.error);
  assert.equal(staleResub.error.code, '23514');

  // Explicit re-subscription with fresh consent_given_at succeeds and preserves token
  const freshResub = await setReaderSubscriptionStatusWithClient(env.client, userId, true, {
    explicitConsent: true,
  });
  assert.equal(freshResub.is_subscribed, true);
  assert.notEqual(freshResub.consent_given_at, legacyConsentAt);
  assert.equal(freshResub.unsubscribe_token, legacyToken);
});

// ============================================================================
// 5. Unsubscribe-token preservation against direct overwrite & RLS isolation
// ============================================================================
test('unsubscribe_token cannot be overwritten by client update, and RLS blocks cross-user writes', async () => {
  const userA = 'u-a';
  const userB = 'u-b';
  const tokenA = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

  const env = createMockSupabaseEnv({
    currentUserId: userA,
    authUsers: [
      { id: userA, email: 'a@example.com', email_confirmed_at: '2026-12-01T00:00:00.000Z' },
      { id: userB, email: 'b@example.com', email_confirmed_at: '2026-12-01T00:00:00.000Z' },
    ],
    subscriptions: [
      {
        id: 'sub-a',
        user_id: userA,
        email: 'a@example.com',
        is_subscribed: true,
        consent_given: true,
        consent_given_at: '2026-12-01T00:00:00.000Z',
        email_verified: true,
        subscribed_at: '2026-12-01T00:00:00.000Z',
        unsubscribed_at: null,
        unsubscribe_token: tokenA,
        created_at: '2026-12-01T00:00:00.000Z',
        updated_at: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 'sub-b',
        user_id: userB,
        email: 'b@example.com',
        is_subscribed: true,
        consent_given: true,
        consent_given_at: '2026-12-01T00:00:00.000Z',
        email_verified: true,
        subscribed_at: '2026-12-01T00:00:00.000Z',
        unsubscribed_at: null,
        unsubscribe_token: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        created_at: '2026-12-01T00:00:00.000Z',
        updated_at: '2026-12-01T00:00:00.000Z',
      },
    ],
  });

  // Attempt to tamper with own unsubscribe_token during unsubscribe
  const updatedA = await env.client
    .from('newsletter_subscriptions')
    .update({
      is_subscribed: false,
      consent_given: false,
      unsubscribe_token: '99999999-9999-4999-8999-999999999999',
    })
    .eq('user_id', userA)
    .select('*')
    .single();
  assert.equal(updatedA.error, null);
  assert.equal(updatedA.data.unsubscribe_token, tokenA);

  // Attempt by userA to modify userB's subscription is rejected by RLS
  const crossUser = await env.client
    .from('newsletter_subscriptions')
    .update({ is_subscribed: false })
    .eq('user_id', userB)
    .select('*')
    .single();
  assert.ok(crossUser.error);
  assert.equal(crossUser.error.code, '42501');
  assert.equal(env.subscriptions.get(userB).is_subscribed, true);
});

// ============================================================================
// 6. Email verification strictly derived from auth.users.email_confirmed_at
// ============================================================================
test('emailVerified is derived exclusively from auth.users.email_confirmed_at (ignores stale DB flag)', async () => {
  const userId = 'u-unverified-1';
  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [{ id: userId, email: 'pending@example.com', email_confirmed_at: null }],
    readerProfiles: [
      { id: userId, full_name: 'Pending Reader', email: 'pending@example.com', created_at: '2026-12-01T00:00:00.000Z', updated_at: '2026-12-01T00:00:00.000Z' },
    ],
    subscriptions: [
      {
        id: 'sub-stale',
        user_id: userId,
        email: 'pending@example.com',
        is_subscribed: true,
        consent_given: true,
        consent_given_at: '2026-12-01T00:00:00.000Z',
        email_verified: true, // stale DB value
        subscribed_at: '2026-12-01T00:00:00.000Z',
        unsubscribed_at: null,
        unsubscribe_token: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
        created_at: '2026-12-01T00:00:00.000Z',
        updated_at: '2026-12-01T00:00:00.000Z',
      },
    ],
  });

  const state = await fetchReaderSessionStateWithClient(env.client);
  assert.equal(state.status, 'ready');
  assert.equal(state.account.emailVerified, false);
});

// ============================================================================
// 7. Duplicate-email handling & SQL/RLS/security static invariants
// ============================================================================
test('duplicate email error helper is accurate and never discloses admin/role information', () => {
  const err = new DuplicateReaderEmailError();
  assert.equal(isDuplicateReaderEmailError(err), true);
  assert.equal(isDuplicateReaderEmailError(new Error('User already registered')), true);
  assert.equal(isDuplicateReaderEmailError(new Error('Network timeout')), false);
  assert.equal(err.message.toLowerCase().includes('admin'), false);
});

// ============================================================================
// 8. Service-level user ownership validation & safe auth trigger consent parsing
// ============================================================================
test('setReaderSubscriptionStatusWithClient rejects unauthenticated and mismatched userId before any DB update', async () => {
  const userA = 'u-owner-a';
  const userB = 'u-owner-b';
  const env = createMockSupabaseEnv({
    currentUserId: null,
    authUsers: [
      { id: userA, email: 'a@example.com', email_confirmed_at: '2026-12-01T00:00:00.000Z' },
      { id: userB, email: 'b@example.com', email_confirmed_at: '2026-12-01T00:00:00.000Z' },
    ],
    subscriptions: [
      {
        id: 'sub-owner-b',
        user_id: userB,
        email: 'b@example.com',
        is_subscribed: true,
        consent_given: true,
        consent_given_at: '2026-12-01T00:00:00.000Z',
        email_verified: true,
        subscribed_at: '2026-12-01T00:00:00.000Z',
        unsubscribed_at: null,
        unsubscribe_token: '12345678-1234-4123-8123-1234567890ab',
        created_at: '2026-12-01T00:00:00.000Z',
        updated_at: '2026-12-01T00:00:00.000Z',
      },
    ],
  });

  // Unauthenticated caller rejected immediately
  await assert.rejects(
    () => setReaderSubscriptionStatusWithClient(env.client, userB, false),
    /Please sign in/
  );
  assert.equal(env.getUpdateCallCount(), 0);

  // Authenticated as userA attempting to update userB rejected BEFORE hitting DB
  env.setCurrentUserId(userA);
  await assert.rejects(
    () =>
      setReaderSubscriptionStatusWithClient(env.client, userB, true, {
        explicitConsent: true,
      }),
    /Forbidden: you can only update your own subscription preferences/
  );
  await assert.rejects(
    () => setReaderSubscriptionStatusWithClient(env.client, userB, false),
    /Forbidden: you can only update your own subscription preferences/
  );
  assert.equal(env.getUpdateCallCount(), 0);
  assert.equal(env.subscriptions.get(userB).is_subscribed, true);
});

test('dashboard unsubscribe and explicit re-subscribe preserve unsubscribe_token and historical timestamps', async () => {
  const userId = 'u-dash-unsub';
  const env = createMockSupabaseEnv({
    currentUserId: userId,
    authUsers: [
      { id: userId, email: 'dash@example.com', email_confirmed_at: '2026-12-01T00:00:00.000Z' },
    ],
  });

  const initial = await completeReaderProfileWithClient(env.client, {
    fullName: 'Dashboard Reader',
    newsletterConsent: true,
  });
  const token = initial.subscription.unsubscribe_token;
  const createdAt = initial.subscription.created_at;
  const firstConsentAt = initial.subscription.consent_given_at;
  const firstSubscribedAt = initial.subscription.subscribed_at;

  // Unsubscribe via dashboard service
  const unsubbed = await setReaderSubscriptionStatusWithClient(env.client, userId, false);
  assert.equal(unsubbed.is_subscribed, false);
  assert.equal(unsubbed.consent_given, false);
  assert.equal(unsubbed.consent_given_at, firstConsentAt);
  assert.equal(unsubbed.subscribed_at, firstSubscribedAt);
  assert.equal(unsubbed.created_at, createdAt);
  assert.equal(unsubbed.unsubscribe_token, token);
  assert.ok(unsubbed.unsubscribed_at);

  // Re-subscribe via dashboard service with explicit consent
  const resubbed = await setReaderSubscriptionStatusWithClient(env.client, userId, true, {
    explicitConsent: true,
  });
  assert.equal(resubbed.is_subscribed, true);
  assert.equal(resubbed.consent_given, true);
  assert.equal(resubbed.created_at, createdAt);
  assert.equal(resubbed.unsubscribe_token, token);
  assert.equal(resubbed.unsubscribed_at, null);
  assert.notEqual(resubbed.consent_given_at, firstConsentAt);
});

test('handle_new_auth_reader safely converts invalid, missing, or null newsletter_consent metadata to FALSE', () => {
  const env = createMockSupabaseEnv();

  const invalidCases = [
    { id: 'u-m1', val: undefined },
    { id: 'u-m2', val: null },
    { id: 'u-m3', val: '' },
    { id: 'u-m4', val: 'maybe' },
    { id: 'u-m5', val: 'yes' },
    { id: 'u-m6', val: '1' },
    { id: 'u-m7', val: 'false' },
    { id: 'u-m8', val: false },
    { id: 'u-m9', val: { nested: true } },
  ];

  for (const c of invalidCases) {
    const res = env.simulateHandleNewAuthReader({
      id: c.id,
      email: `${c.id}@example.com`,
      email_confirmed_at: null,
      raw_user_meta_data: {
        full_name: 'Safe Metadata Reader',
        newsletter_consent: c.val,
      },
    });
    assert.equal(res.skipped, false);
    assert.equal(res.subscription.is_subscribed, false, `Expected FALSE for ${String(c.val)}`);
    assert.equal(res.subscription.consent_given, false, `Expected consent FALSE for ${String(c.val)}`);
    assert.equal(res.subscription.consent_given_at, null);
  }

  // Explicit true / ' TRUE ' opts in cleanly
  for (const [id, val] of [
    ['u-t1', true],
    ['u-t2', ' TRUE '],
  ]) {
    const res = env.simulateHandleNewAuthReader({
      id,
      email: `${id}@example.com`,
      email_confirmed_at: '2026-12-19T10:00:00.000Z',
      raw_user_meta_data: {
        full_name: 'Opted In Reader',
        newsletter_consent: val,
      },
    });
    assert.equal(res.skipped, false);
    assert.equal(res.subscription.is_subscribed, true);
    assert.equal(res.subscription.consent_given, true);
    assert.ok(res.subscription.consent_given_at);
    assert.equal(res.subscription.email_verified, true);
  }

  // Missing full_name or null email skips safely without throwing
  assert.equal(
    env.simulateHandleNewAuthReader({
      id: 'u-skip-admin',
      email: 'admin@example.com',
      raw_user_meta_data: {},
    }).skipped,
    true
  );
  assert.equal(
    env.simulateHandleNewAuthReader({
      id: 'u-skip-no-email',
      email: null,
      raw_user_meta_data: { full_name: 'Phone Only User', newsletter_consent: true },
    }).skipped,
    true
  );
});

test('SQL migration and frontend codebase preserve all RLS, consent, trigger compatibility, and security invariants', () => {
  const sqlBase = fs.readFileSync('supabase/migrations/20261214_reader_newsletter.sql', 'utf8');
  const sqlFix = fs.readFileSync('supabase/migrations/20261219_reader_sync_fix.sql', 'utf8');
  const sqlNoComments = sqlFix.replace(/--.*$/gm, '');
  const sqlTopLevel = sqlNoComments.replace(/\$\$[\s\S]*?\$\$/g, '');

  // Base RLS preserved
  assert.ok(sqlBase.includes('Readers can insert own profile'));
  assert.ok(sqlBase.includes('Readers can update own subscription'));

  // Additive migration invariants & trigger compatibility with 20261214
  assert.ok(sqlNoComments.includes('ALTER COLUMN consent_given_at DROP NOT NULL'));
  assert.ok(sqlNoComments.includes('NEW.unsubscribe_token := OLD.unsubscribe_token;'));
  assert.ok(sqlNoComments.includes('Updated newsletter consent is required to re-subscribe.'));
  assert.ok(sqlNoComments.includes('NEW.email_verified := COALESCE(v_confirmed, FALSE);'));
  assert.ok(sqlNoComments.includes("v_consent := (v_raw_consent = 'true');"));
  assert.equal(sqlNoComments.includes('::BOOLEAN'), false, 'Must not use unsafe ::BOOLEAN cast on metadata');
  assert.equal(
    (sqlNoComments.match(/SET search_path = public, auth/g) || []).length,
    3,
    'All 3 SECURITY DEFINER functions must pin search_path'
  );
  assert.equal(sqlNoComments.includes('admin_users'), false);
  assert.equal(/^\s*(INSERT|UPDATE|DELETE)\s+/im.test(sqlTopLevel), false);
  assert.equal(sqlFix.includes('237a8c99-8c7b-436b-8c3b-662b2d387fe5'), false);
  assert.equal(sqlFix.includes('yahayatohir2003@gmail.com'), false);

  // autoCreate completely removed
  const readerService = fs.readFileSync('src/services/readerService.ts', 'utf8');
  const readerCore = fs.readFileSync('src/services/readerSyncCore.ts', 'utf8');
  assert.equal(readerService.includes('autoCreate'), false);
  assert.equal(readerService.includes('fetchCurrentReaderAccount'), false);
  assert.equal(readerCore.includes('autoCreate'), false);
  assert.ok(readerCore.includes('if (user.id !== userId)'));

  // No service_role or server secrets in modified frontend files
  for (const file of [
    'src/types/reader.ts',
    'src/services/readerSyncCore.ts',
    'src/services/readerService.ts',
    'src/components/NewsletterBanner.tsx',
    'src/pages/ReaderAccountPage.tsx',
    'src/pages/ReaderLoginPage.tsx',
    'src/pages/ReaderRegisterPage.tsx',
  ]) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(content.includes('service_role'), false, `service_role leaked in ${file}`);
    assert.equal(content.includes('RESEND_API_KEY'), false, `RESEND_API_KEY leaked in ${file}`);
    assert.equal(content.includes('GEMINI_API_KEY'), false, `GEMINI_API_KEY leaked in ${file}`);
  }
});
