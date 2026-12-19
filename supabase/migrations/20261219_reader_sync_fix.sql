-- =============================================================================
-- AJIT.dev — Reader Profile & Newsletter Synchronization Integrity Fix
-- Additive, non-destructive migration (preserves all existing subscribers,
-- reader_profiles, admin_users, articles, unsubscribe_by_token, and notifications)
-- =============================================================================
-- Run in Supabase Dashboard -> SQL Editor AFTER 20261214_reader_newsletter.sql.
--
-- What this migration fixes:
--   1. Drops the NOT NULL constraint and NOW() default on
--      newsletter_subscriptions.consent_given_at, and sets is_subscribed and
--      consent_given defaults to FALSE so existing authenticated users can
--      complete their reader profile without being silently auto-subscribed
--      or hitting a NOT NULL constraint error when consent_given = FALSE.
--   2. Strengthens public.enforce_subscription_integrity() to:
--      - Derive email_verified exclusively from auth.users.email_confirmed_at.
--      - Derive email authoritatively from auth.users.email.
--      - Lock unsubscribe_token, user_id, and created_at against client overwrite.
--      - Preserve historical consent_given_at, subscribed_at, and unsubscribed_at.
--      - Withdraw active consent_given (FALSE) on unsubscribe while keeping
--        historical consent_given_at intact.
--      - Enforce database-level consent presence (no subscription when
--        consent_given = FALSE, and reject stale partial re-subscribe updates
--        on legacy rows where consent_given_at is unchanged). Actual human
--        consent is collected via the explicit UI opt-in checkbox and service
--        validation; DB checks enforce structural consent integrity.
--   3. Makes newsletter_consent metadata parsing in handle_new_auth_reader()
--      safe against invalid, missing, or null values (always defaults to FALSE).
--   4. Keeps reader_profiles.email authoritatively synced with auth.users.email.
--   5. Preserves all RLS policies, admin_users isolation, unsubscribe_by_token,
--      and existing subscriber rows (no automatic backfill or auto-subscribe).
-- =============================================================================

-- 1. Make consent_given_at nullable and default new rows to opt-in FALSE
ALTER TABLE public.newsletter_subscriptions
  ALTER COLUMN is_subscribed SET DEFAULT FALSE,
  ALTER COLUMN consent_given SET DEFAULT FALSE,
  ALTER COLUMN consent_given_at DROP NOT NULL,
  ALTER COLUMN consent_given_at DROP DEFAULT;

-- 2. Keep reader_profiles.email authoritative from auth.users
CREATE OR REPLACE FUNCTION public.enforce_reader_profile_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_auth_email TEXT;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.id := OLD.id;
    NEW.created_at := OLD.created_at;
  END IF;

  SELECT email
    INTO v_auth_email
  FROM auth.users
  WHERE id = NEW.id;

  IF v_auth_email IS NOT NULL THEN
    NEW.email := lower(trim(v_auth_email));
  END IF;

  NEW.full_name := trim(NEW.full_name);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reader_profiles_enforce_integrity ON public.reader_profiles;
CREATE TRIGGER trg_reader_profiles_enforce_integrity
  BEFORE INSERT OR UPDATE ON public.reader_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_reader_profile_integrity();

-- 3. Strengthen newsletter_subscriptions integrity trigger
CREATE OR REPLACE FUNCTION public.enforce_subscription_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_confirmed BOOLEAN;
  v_auth_email TEXT;
BEGIN
  -- Protect immutable identity & security columns on UPDATE
  IF TG_OP = 'UPDATE' THEN
    NEW.id := OLD.id;
    NEW.user_id := OLD.user_id;
    NEW.unsubscribe_token := OLD.unsubscribe_token;
    NEW.created_at := OLD.created_at;
  END IF;

  -- Always derive email verification and email address strictly from auth.users
  SELECT (email_confirmed_at IS NOT NULL), email
    INTO v_confirmed, v_auth_email
  FROM auth.users
  WHERE id = NEW.user_id;

  NEW.email_verified := COALESCE(v_confirmed, FALSE);
  IF v_auth_email IS NOT NULL THEN
    NEW.email := lower(trim(v_auth_email));
  END IF;

  NEW.consent_given := COALESCE(NEW.consent_given, FALSE);
  NEW.is_subscribed := COALESCE(NEW.is_subscribed, FALSE);

  -- INSERT rules
  IF TG_OP = 'INSERT' THEN
    IF NEW.is_subscribed = TRUE THEN
      IF NEW.consent_given <> TRUE THEN
        RAISE EXCEPTION 'Explicit newsletter consent is required to subscribe.'
          USING ERRCODE = '23514';
      END IF;
      NEW.consent_given_at := NOW();
      NEW.subscribed_at := NOW();
      NEW.unsubscribed_at := NULL;
    ELSE
      IF NEW.consent_given = TRUE THEN
        NEW.consent_given_at := COALESCE(NEW.consent_given_at, NOW());
      ELSE
        NEW.consent_given_at := NULL;
      END IF;
      NEW.subscribed_at := NULL;
      NEW.unsubscribed_at := COALESCE(NEW.unsubscribed_at, NOW());
    END IF;

    RETURN NEW;
  END IF;

  -- UPDATE rules: handle each subscription state transition explicitly
  IF OLD.is_subscribed = FALSE AND NEW.is_subscribed = TRUE THEN
    -- Transition FALSE -> TRUE (first opt-in or re-subscription):
    -- Database enforcement against missing consent. (Human consent is captured
    -- by the explicit frontend opt-in checkbox and service-layer validation.)
    IF NEW.consent_given <> TRUE THEN
      RAISE EXCEPTION 'Explicit newsletter consent is required to subscribe.'
        USING ERRCODE = '23514';
    END IF;

    -- Technical guard for legacy pre-migration unsubscribed rows where
    -- OLD.consent_given remained TRUE: reject partial updates that flip
    -- is_subscribed = TRUE without supplying an updated consent_given_at.
    IF OLD.consent_given = TRUE
       AND (NEW.consent_given_at IS NULL OR NEW.consent_given_at IS NOT DISTINCT FROM OLD.consent_given_at) THEN
      RAISE EXCEPTION 'Updated newsletter consent is required to re-subscribe.'
        USING ERRCODE = '23514';
    END IF;

    NEW.consent_given := TRUE;
    NEW.consent_given_at := NOW();
    NEW.subscribed_at := NOW();
    NEW.unsubscribed_at := NULL;

  ELSIF OLD.is_subscribed = TRUE AND NEW.is_subscribed = FALSE THEN
    -- Transition TRUE -> FALSE (unsubscribe via dashboard or unsubscribe_by_token):
    -- Withdraw active consent_given while preserving historical timestamps and token.
    NEW.is_subscribed := FALSE;
    NEW.consent_given := FALSE;
    NEW.consent_given_at := OLD.consent_given_at;
    NEW.subscribed_at := OLD.subscribed_at;
    NEW.unsubscribed_at := NOW();

  ELSIF OLD.is_subscribed = TRUE AND NEW.is_subscribed = TRUE THEN
    -- Remaining subscribed (e.g. email or email_verified sync from auth.users):
    -- Preserve historical consent and subscription timestamps.
    IF NEW.consent_given <> TRUE THEN
      RAISE EXCEPTION 'Explicit newsletter consent is required while subscribed.'
        USING ERRCODE = '23514';
    END IF;
    NEW.consent_given_at := COALESCE(OLD.consent_given_at, NOW());
    NEW.subscribed_at := COALESCE(OLD.subscribed_at, NOW());
    NEW.unsubscribed_at := NULL;

  ELSE
    -- Remaining unsubscribed (OLD.is_subscribed = FALSE AND NEW.is_subscribed = FALSE):
    -- Preserve all historical consent and unsubscribe timestamps untouched.
    NEW.consent_given := OLD.consent_given;
    NEW.consent_given_at := OLD.consent_given_at;
    NEW.subscribed_at := OLD.subscribed_at;
    NEW.unsubscribed_at := COALESCE(OLD.unsubscribed_at, NOW());
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_newsletter_enforce_integrity ON public.newsletter_subscriptions;
CREATE TRIGGER trg_newsletter_enforce_integrity
  BEFORE INSERT OR UPDATE ON public.newsletter_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_subscription_integrity();

-- 4. Keep auth.users signup trigger aligned with nullable consent_given_at
--    and safe metadata parsing (invalid/missing/null newsletter_consent -> FALSE;
--    still skips non-reader/admin accounts without valid full_name or email)
CREATE OR REPLACE FUNCTION public.handle_new_auth_reader()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_full_name TEXT;
  v_raw_consent TEXT;
  v_consent BOOLEAN;
  v_verified BOOLEAN;
BEGIN
  v_full_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  IF v_full_name IS NULL
     OR char_length(v_full_name) < 2
     OR NEW.email IS NULL
     OR trim(NEW.email) = '' THEN
    RETURN NEW;
  END IF;

  -- Safe boolean conversion: never casts arbitrary text with ::BOOLEAN (avoids 22P02).
  -- Only an explicit case-insensitive 'true' opts in; missing, null, or invalid -> FALSE.
  v_raw_consent := lower(trim(COALESCE(NEW.raw_user_meta_data->>'newsletter_consent', '')));
  v_consent := (v_raw_consent = 'true');
  v_verified := (NEW.email_confirmed_at IS NOT NULL);

  INSERT INTO public.reader_profiles (id, full_name, email)
  VALUES (NEW.id, v_full_name, lower(trim(NEW.email)))
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = EXCLUDED.email;

  INSERT INTO public.newsletter_subscriptions (
    user_id,
    email,
    is_subscribed,
    consent_given,
    consent_given_at,
    email_verified,
    subscribed_at,
    unsubscribed_at
  )
  VALUES (
    NEW.id,
    lower(trim(NEW.email)),
    v_consent,
    v_consent,
    CASE WHEN v_consent THEN NOW() ELSE NULL END,
    v_verified,
    CASE WHEN v_consent THEN NOW() ELSE NULL END,
    CASE WHEN v_consent THEN NULL ELSE NOW() END
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;
