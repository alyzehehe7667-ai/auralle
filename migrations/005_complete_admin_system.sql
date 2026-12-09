-- Complete Auralle Admin Dashboard schema extensions
ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended'));

ALTER TABLE photos ADD COLUMN IF NOT EXISTS admin_consent BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE photos ADD COLUMN IF NOT EXISTS admin_consent_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS photos_admin_consent_idx ON photos (admin_consent, created_at DESC) WHERE admin_consent = true;

ALTER TABLE pakistani_products ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE pakistani_products ADD COLUMN IF NOT EXISTS usage_instructions TEXT;

ALTER TABLE ingredients ADD COLUMN IF NOT EXISTS compatibility TEXT;
ALTER TABLE ingredients ADD COLUMN IF NOT EXISTS warnings TEXT;

-- Uploaded product images stored safely in Postgres (serverless-compatible for Vercel)
CREATE TABLE IF NOT EXISTS product_images (
  id         BIGSERIAL PRIMARY KEY,
  mime       TEXT NOT NULL,
  data       BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Metadata-only chatbot usage & latency logs (no private message contents stored)
CREATE TABLE IF NOT EXISTS chat_logs (
  id               BIGSERIAL PRIMARY KEY,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  status_code      SMALLINT NOT NULL,
  latency_ms       INTEGER NOT NULL,
  topic_category   TEXT NOT NULL,
  error_code       TEXT,
  is_authenticated BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS chat_logs_created_idx ON chat_logs (created_at DESC);

-- Editable editorial content overrides (Glow Routine & Color Studio)
CREATE TABLE IF NOT EXISTS site_content (
  section_key TEXT PRIMARY KEY,
  data        JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by  UUID REFERENCES users(id) ON DELETE SET NULL
);
