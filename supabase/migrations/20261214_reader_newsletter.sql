-- =============================================================================
-- AJIT.dev — Reader Membership, Newsletter Subscriptions & Article Notifications
-- Additive Migration (preserves existing admin_users, articles, and blog-images)
-- =============================================================================
-- Run this script in Supabase Dashboard -> SQL Editor AFTER supabase/schema.sql.
--
-- IMPORTANT SUPABASE AUTH SETTINGS FOR READER MEMBERSHIP:
--   1. Authentication -> Providers -> Email:
--      - Enable Email provider
--      - Allow new users to sign up: ON (for public reader accounts)
--      - Confirm email: ON (mandatory so only verified emails receive newsletters)
--   2. Authentication -> URL Configuration:
--      - Set Site URL to your live domain (e.g. https://your-site.vercel.app)
--      - Add Redirect URLs:
--          http://localhost:5173/reader/account
--          http://localhost:5173/reader/reset-password
--          https://your-site.vercel.app/reader/account
--          https://your-site.vercel.app/reader/reset-password
--   3. Admin Security Isolation:
--      - Public reader signups NEVER insert into public.admin_users.
--      - public.admin_users remains strictly admin-only with zero client write policies.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Reader Profiles (strictly separate from public.admin_users)
CREATE TABLE IF NOT EXISTS public.reader_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.set_generic_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reader_profiles_updated_at ON public.reader_profiles;
CREATE TRIGGER trg_reader_profiles_updated_at
  BEFORE UPDATE ON public.reader_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_generic_updated_at();

ALTER TABLE public.reader_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Readers can view own profile" ON public.reader_profiles;
CREATE POLICY "Readers can view own profile"
  ON public.reader_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Readers can insert own profile" ON public.reader_profiles;
CREATE POLICY "Readers can insert own profile"
  ON public.reader_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Readers can update own profile" ON public.reader_profiles;
CREATE POLICY "Readers can update own profile"
  ON public.reader_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 2. Newsletter Subscriptions
CREATE TABLE IF NOT EXISTS public.newsletter_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  is_subscribed BOOLEAN NOT NULL DEFAULT TRUE,
  consent_given BOOLEAN NOT NULL DEFAULT TRUE,
  consent_given_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  subscribed_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  unsubscribe_token UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_newsletter_active_verified
  ON public.newsletter_subscriptions (is_subscribed, email_verified);

DROP TRIGGER IF EXISTS trg_newsletter_subscriptions_updated_at ON public.newsletter_subscriptions;
CREATE TRIGGER trg_newsletter_subscriptions_updated_at
  BEFORE UPDATE ON public.newsletter_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_generic_updated_at();

-- Prevent any client from spoofing email_verified = true before Supabase confirms the email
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
  SELECT (email_confirmed_at IS NOT NULL), email
    INTO v_confirmed, v_auth_email
  FROM auth.users
  WHERE id = NEW.user_id;

  NEW.email_verified = COALESCE(v_confirmed, FALSE);
  IF v_auth_email IS NOT NULL THEN
    NEW.email = lower(trim(v_auth_email));
  END IF;

  IF NEW.is_subscribed = TRUE THEN
    IF NEW.subscribed_at IS NULL THEN
      NEW.subscribed_at = NOW();
    END IF;
    NEW.unsubscribed_at = NULL;
  ELSE
    IF NEW.unsubscribed_at IS NULL THEN
      NEW.unsubscribed_at = NOW();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_newsletter_enforce_integrity ON public.newsletter_subscriptions;
CREATE TRIGGER trg_newsletter_enforce_integrity
  BEFORE INSERT OR UPDATE ON public.newsletter_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_subscription_integrity();

ALTER TABLE public.newsletter_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Readers can view own subscription" ON public.newsletter_subscriptions;
CREATE POLICY "Readers can view own subscription"
  ON public.newsletter_subscriptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Readers can insert own subscription" ON public.newsletter_subscriptions;
CREATE POLICY "Readers can insert own subscription"
  ON public.newsletter_subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Readers can update own subscription" ON public.newsletter_subscriptions;
CREATE POLICY "Readers can update own subscription"
  ON public.newsletter_subscriptions
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. Automatic Auth -> Reader Profile & Subscription Sync Triggers
CREATE OR REPLACE FUNCTION public.handle_new_auth_reader()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_full_name TEXT;
  v_consent BOOLEAN;
  v_verified BOOLEAN;
BEGIN
  -- Only auto-create reader records when signup metadata includes full_name or reader role
  v_full_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  IF v_full_name IS NULL THEN
    RETURN NEW;
  END IF;

  v_consent := COALESCE((NEW.raw_user_meta_data->>'newsletter_consent')::BOOLEAN, FALSE);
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

DROP TRIGGER IF EXISTS on_auth_user_created_reader ON auth.users;
CREATE TRIGGER on_auth_user_created_reader
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_reader();

CREATE OR REPLACE FUNCTION public.handle_auth_user_email_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  UPDATE public.reader_profiles
  SET email = lower(trim(NEW.email))
  WHERE id = NEW.id;

  UPDATE public.newsletter_subscriptions
  SET email = lower(trim(NEW.email)),
      email_verified = (NEW.email_confirmed_at IS NOT NULL)
  WHERE user_id = NEW.id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_updated_reader ON auth.users;
CREATE TRIGGER on_auth_user_updated_reader
  AFTER UPDATE OF email_confirmed_at, email ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_auth_user_email_sync();

-- 4. Secure One-Click Token Unsubscribe RPC (no login required, leaks zero PII)
CREATE OR REPLACE FUNCTION public.unsubscribe_by_token(p_token UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_was_subscribed BOOLEAN;
BEGIN
  SELECT is_subscribed
    INTO v_was_subscribed
  FROM public.newsletter_subscriptions
  WHERE unsubscribe_token = p_token;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'reason', 'invalid_token'
    );
  END IF;

  IF v_was_subscribed = FALSE THEN
    RETURN jsonb_build_object(
      'ok', TRUE,
      'already_unsubscribed', TRUE
    );
  END IF;

  UPDATE public.newsletter_subscriptions
  SET is_subscribed = FALSE,
      unsubscribed_at = NOW()
  WHERE unsubscribe_token = p_token;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'already_unsubscribed', FALSE
  );
END;
$$;

REVOKE ALL ON FUNCTION public.unsubscribe_by_token(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.unsubscribe_by_token(UUID) TO anon, authenticated;

-- 5. Article Notification Delivery Tracking (Duplicate Prevention & Auditability)
CREATE TABLE IF NOT EXISTS public.article_notification_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID UNIQUE NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'completed', 'partial', 'failed', 'skipped')),
  total_recipients INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  error_summary TEXT,
  triggered_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.article_notification_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES public.article_notification_runs(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.newsletter_subscriptions(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  provider_message_id TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (article_id, subscription_id)
);

CREATE INDEX IF NOT EXISTS idx_deliveries_run_status
  ON public.article_notification_deliveries (run_id, status);

ALTER TABLE public.article_notification_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_notification_deliveries ENABLE ROW LEVEL SECURITY;

-- Only admins may inspect notification run stats; Edge Function writes with service_role
DROP POLICY IF EXISTS "Admins can view notification runs" ON public.article_notification_runs;
CREATE POLICY "Admins can view notification runs"
  ON public.article_notification_runs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view notification deliveries" ON public.article_notification_deliveries;
CREATE POLICY "Admins can view notification deliveries"
  ON public.article_notification_deliveries
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 6. Privacy-Respecting Admin Newsletter Overview RPC (masks subscriber emails)
CREATE OR REPLACE FUNCTION public.mask_email(p_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_local TEXT;
  v_domain TEXT;
BEGIN
  IF p_email IS NULL OR position('@' IN p_email) = 0 THEN
    RETURN '***';
  END IF;
  v_local := split_part(p_email, '@', 1);
  v_domain := split_part(p_email, '@', 2);
  IF char_length(v_local) <= 2 THEN
    RETURN left(v_local, 1) || '***@' || v_domain;
  END IF;
  RETURN left(v_local, 2) || '***@' || v_domain;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_admin_newsletter_overview()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_summary JSONB;
  v_recent JSONB;
  v_runs JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator access required' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'total_readers', (SELECT COUNT(*) FROM public.reader_profiles),
    'active_subscribers', (
      SELECT COUNT(*) FROM public.newsletter_subscriptions
      WHERE is_subscribed = TRUE AND email_verified = TRUE
    ),
    'unsubscribed_readers', (
      SELECT COUNT(*) FROM public.newsletter_subscriptions
      WHERE is_subscribed = FALSE
    ),
    'pending_verification', (
      SELECT COUNT(*) FROM public.newsletter_subscriptions
      WHERE is_subscribed = TRUE AND email_verified = FALSE
    )
  ) INTO v_summary;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_recent
  FROM (
    SELECT
      s.id,
      COALESCE(p.full_name, 'Reader') AS full_name,
      public.mask_email(s.email) AS masked_email,
      s.is_subscribed,
      s.email_verified,
      s.subscribed_at,
      s.unsubscribed_at,
      s.created_at
    FROM public.newsletter_subscriptions s
    LEFT JOIN public.reader_profiles p ON p.id = s.user_id
    ORDER BY s.created_at DESC
    LIMIT 15
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb)
  INTO v_runs
  FROM (
    SELECT
      nr.id,
      nr.article_id,
      a.title AS article_title,
      a.slug AS article_slug,
      nr.status,
      nr.total_recipients,
      nr.sent_count,
      nr.failed_count,
      nr.error_summary,
      nr.started_at,
      nr.completed_at
    FROM public.article_notification_runs nr
    INNER JOIN public.articles a ON a.id = nr.article_id
    ORDER BY nr.started_at DESC
    LIMIT 30
  ) r;

  RETURN jsonb_build_object(
    'summary', v_summary,
    'recent_subscriptions', v_recent,
    'delivery_runs', v_runs
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_newsletter_overview() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_admin_newsletter_overview() TO authenticated;
