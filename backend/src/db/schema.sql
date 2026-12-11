-- CyberRakshak AI database schema (PostgreSQL / Supabase).
-- The backend runs this file on every start. Every statement is safe to repeat.
--
-- The tables live in their own schema, "cyberrakshak", not in "public". Supabase's
-- automatic REST API only exposes "public", and row-level security is switched on with
-- no policies, so the API roles (anon, authenticated) can never read these tables.
-- Only the backend, which connects as the table owner, can.

BEGIN;

-- Two backend instances starting at once must not create the tables at the same time.
SELECT pg_advisory_xact_lock(7245010);

CREATE SCHEMA IF NOT EXISTS cyberrakshak;

CREATE TABLE IF NOT EXISTS cyberrakshak.users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name    text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 60),
  email           text NOT NULL UNIQUE CHECK (char_length(email) <= 254 AND email = lower(email)),
  password_hash   text NOT NULL,
  role            text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status          text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  email_verified  boolean NOT NULL DEFAULT false,
  -- Raising this number signs the user out on every device.
  token_version   integer NOT NULL DEFAULT 0,
  failed_logins   integer NOT NULL DEFAULT 0,
  lock_until      timestamptz,
  retention_days  integer NOT NULL DEFAULT 30 CHECK (retention_days IN (7, 30, 90)),
  save_reports    boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- Saved check results. Deleted automatically after the user's retention period.
CREATE TABLE IF NOT EXISTS cyberrakshak.analyses (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid REFERENCES cyberrakshak.users (id) ON DELETE CASCADE,
  input_type      text NOT NULL CHECK (input_type IN ('text', 'url', 'job', 'qr', 'screenshot')),
  risk_label      text NOT NULL,
  categories      text[] NOT NULL DEFAULT '{}',
  findings        jsonb NOT NULL DEFAULT '[]',
  engine_version  text,
  ml_model        text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL DEFAULT now() + interval '30 days'
);
CREATE INDEX IF NOT EXISTS analyses_user_created_idx ON cyberrakshak.analyses (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS analyses_expires_idx ON cyberrakshak.analyses (expires_at);

-- One feedback per result. No foreign key to analyses on purpose: the feedback copies what
-- it needs from the result, so it stays useful after the result itself expires.
CREATE TABLE IF NOT EXISTS cyberrakshak.feedback (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id     uuid NOT NULL UNIQUE,
  user_id         uuid REFERENCES cyberrakshak.users (id) ON DELETE CASCADE,
  rating          text NOT NULL CHECK (rating IN ('helpful', 'too_cautious', 'missed_something', 'unclear')),
  note            text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  input_type      text,
  risk_label      text,
  engine_version  text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL DEFAULT now() + interval '180 days'
);
CREATE INDEX IF NOT EXISTS feedback_user_idx ON cyberrakshak.feedback (user_id);
CREATE INDEX IF NOT EXISTS feedback_expires_idx ON cyberrakshak.feedback (expires_at);

-- One-time links for email verification and password reset. Only a hash of the link's code is stored.
CREATE TABLE IF NOT EXISTS cyberrakshak.auth_tokens (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES cyberrakshak.users (id) ON DELETE CASCADE,
  type            text NOT NULL CHECK (type IN ('verify_email', 'reset_password')),
  token_hash      text NOT NULL UNIQUE,
  expires_at      timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_tokens_user_type_idx ON cyberrakshak.auth_tokens (user_id, type);
CREATE INDEX IF NOT EXISTS auth_tokens_expires_idx ON cyberrakshak.auth_tokens (expires_at);

-- Community reports. Only links are stored in readable form (indicator_value).
-- Phones, UPI IDs and emails exist only as a keyed hash.
CREATE TABLE IF NOT EXISTS cyberrakshak.community_reports (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category         text NOT NULL CHECK (category IN ('phishing_link', 'fake_job', 'impersonation', 'scam_message', 'scam_number', 'payment_request')),
  indicator_type   text NOT NULL CHECK (indicator_type IN ('url', 'phone', 'upi', 'email')),
  indicator_value  text CHECK (char_length(indicator_value) <= 400),
  indicator_hash   text NOT NULL UNIQUE,
  display          text CHECK (char_length(display) <= 400),
  description      text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  reporters        uuid[] NOT NULL DEFAULT '{}',
  created_by       uuid REFERENCES cyberrakshak.users (id) ON DELETE SET NULL,
  report_count     integer NOT NULL DEFAULT 1,
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'removed')),
  moderation_note  text NOT NULL DEFAULT '' CHECK (char_length(moderation_note) <= 200),
  reviewed_by      uuid REFERENCES cyberrakshak.users (id) ON DELETE SET NULL,
  reviewed_at      timestamptz,
  -- [{ "userId": "...", "reason": "...", "createdAt": "..." }]
  disputes         jsonb NOT NULL DEFAULT '[]',
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS community_reports_status_idx ON cyberrakshak.community_reports (status);
CREATE INDEX IF NOT EXISTS community_reports_created_idx ON cyberrakshak.community_reports (created_at);
CREATE INDEX IF NOT EXISTS community_reports_created_by_idx ON cyberrakshak.community_reports (created_by);
CREATE INDEX IF NOT EXISTS community_reports_reporters_idx ON cyberrakshak.community_reports USING gin (reporters);

-- Security-relevant admin actions. Holds no report content or personal data.
CREATE TABLE IF NOT EXISTS cyberrakshak.audit_logs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id     uuid REFERENCES cyberrakshak.users (id) ON DELETE SET NULL,
  action       text NOT NULL CHECK (char_length(action) <= 40),
  target_type  text CHECK (char_length(target_type) <= 40),
  target_id    uuid,
  note         text NOT NULL DEFAULT '' CHECK (char_length(note) <= 200),
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON cyberrakshak.audit_logs (created_at DESC);

-- Lock the tables away from Supabase's public API roles.
ALTER TABLE cyberrakshak.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyberrakshak.analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyberrakshak.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyberrakshak.auth_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyberrakshak.community_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE cyberrakshak.audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON SCHEMA cyberrakshak FROM PUBLIC;

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA cyberrakshak FROM %I', r);
      EXECUTE format('REVOKE ALL ON SCHEMA cyberrakshak FROM %I', r);
    END IF;
  END LOOP;
END
$$;

COMMIT;
