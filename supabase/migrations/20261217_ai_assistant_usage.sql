-- =============================================================================
-- AJIT.dev — AI Writing Assistant Rate-Limit & Usage Log (Additive Migration)
-- =============================================================================
-- Run in Supabase Dashboard -> SQL Editor AFTER supabase/schema.sql.
-- Tracks per-admin request timestamps only (no prompts, no API keys, no PII)
-- so free-tier Gemini API usage stays protected against accidental bursts.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.ai_assistant_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL
    CHECK (action_type IN ('write_article', 'create_tutorial', 'generate_news', 'edit_draft')),
  model TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ok'
    CHECK (status IN ('ok', 'rate_limited', 'quota_exceeded', 'error')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_assistant_requests_admin_time
  ON public.ai_assistant_requests (admin_user_id, created_at DESC);

ALTER TABLE public.ai_assistant_requests ENABLE ROW LEVEL SECURITY;

-- Only authorized administrators may read usage logs; Edge Function writes with service_role
DROP POLICY IF EXISTS "Admins can view own AI usage logs" ON public.ai_assistant_requests;
CREATE POLICY "Admins can view own AI usage logs"
  ON public.ai_assistant_requests
  FOR SELECT
  TO authenticated
  USING (public.is_admin() AND auth.uid() = admin_user_id);
