CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  CREATE TYPE user_role AS ENUM ('MANAGER', 'TECHNICIAN');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE module_status AS ENUM ('HEALTHY', 'SERVICE_DUE', 'URGENT');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE maintenance_status AS ENUM ('CHECKED', 'SERVICE_REQUIRED', 'URGENT_ACTION');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_code VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  location VARCHAR(255) NOT NULL,
  status module_status NOT NULL DEFAULT 'HEALTHY',
  last_checked_at TIMESTAMPTZ,
  error_count INTEGER NOT NULL DEFAULT 0 CHECK (error_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS maintenance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  raw_log TEXT NOT NULL,
  temperature NUMERIC(5,2),
  fan_rpm INTEGER CHECK (fan_rpm IS NULL OR fan_rpm >= 0),
  error_count_snapshot INTEGER NOT NULL DEFAULT 0 CHECK (error_count_snapshot >= 0),
  maintenance_status maintenance_status NOT NULL DEFAULT 'CHECKED',
  checked_by UUID REFERENCES users(id) ON DELETE SET NULL,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  maintenance_log_id UUID NOT NULL REFERENCES maintenance_logs(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  priority_label VARCHAR(30) NOT NULL,
  hashtag VARCHAR(100),
  model_name VARCHAR(100) NOT NULL DEFAULT 'gemini-1.5-flash',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_ai_content_maintenance_log_id UNIQUE (maintenance_log_id)
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_password_reset_tokens_token_hash UNIQUE (token_hash)
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

CREATE INDEX IF NOT EXISTS idx_modules_status ON modules(status);
CREATE INDEX IF NOT EXISTS idx_modules_last_checked_at ON modules(last_checked_at);

CREATE INDEX IF NOT EXISTS idx_maintenance_logs_module_id ON maintenance_logs(module_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_logs_checked_by ON maintenance_logs(checked_by);
CREATE INDEX IF NOT EXISTS idx_maintenance_logs_checked_at ON maintenance_logs(checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_logs_module_checked_at ON maintenance_logs(module_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_logs_status ON maintenance_logs(maintenance_status);

CREATE INDEX IF NOT EXISTS idx_ai_content_priority_label ON ai_content(priority_label);
CREATE INDEX IF NOT EXISTS idx_ai_content_model_name ON ai_content(model_name);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_active
  ON password_reset_tokens(user_id, expires_at)
  WHERE used_at IS NULL;

DROP TRIGGER IF EXISTS trg_users_set_updated_at ON users;
CREATE TRIGGER trg_users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_modules_set_updated_at ON modules;
CREATE TRIGGER trg_modules_set_updated_at
BEFORE UPDATE ON modules
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_maintenance_logs_set_updated_at ON maintenance_logs;
CREATE TRIGGER trg_maintenance_logs_set_updated_at
BEFORE UPDATE ON maintenance_logs
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_ai_content_set_updated_at ON ai_content;
CREATE TRIGGER trg_ai_content_set_updated_at
BEFORE UPDATE ON ai_content
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();