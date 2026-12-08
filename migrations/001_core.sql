-- Auralle core schema: accounts, sessions, profiles, tracking
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,            -- SHA-256 of the session token (raw token lives only in the cookie)
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS profiles (
  user_id            UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  skin_type          TEXT,
  skin_concerns      TEXT[] NOT NULL DEFAULT '{}',
  sensitivity        TEXT,
  hair_type          TEXT,
  hair_concerns      TEXT[] NOT NULL DEFAULT '{}',
  makeup_style       TEXT,
  makeup_preferences TEXT[] NOT NULL DEFAULT '{}',
  budget             TEXT,
  photo_consent      BOOLEAN NOT NULL DEFAULT false,
  consent_at         TIMESTAMPTZ,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Numeric scan results only. Photos are NOT stored here.
CREATE TABLE IF NOT EXISTS scan_results (
  id            BIGSERIAL PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  skin_type     TEXT,
  oiliness      SMALLINT,
  dryness       SMALLINT,
  redness       SMALLINT,
  unevenness    SMALLINT,
  tone_hex      TEXT,
  lab_l         REAL,
  lab_a         REAL,
  lab_b         REAL,
  ita           REAL,
  undertone     TEXT,
  face_shape    TEXT,
  concerns      JSONB NOT NULL DEFAULT '[]',
  questionnaire JSONB NOT NULL DEFAULT '{}',
  quality       JSONB NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS scan_results_user_idx ON scan_results(user_id, created_at DESC);

-- Photos saved ONLY when the user consents and explicitly chooses to save.
CREATE TABLE IF NOT EXISTS photos (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('before','after','progress')),
  mime       TEXT NOT NULL,
  data       BYTEA NOT NULL,
  note       TEXT,
  taken_on   DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS photos_user_idx ON photos(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS journal_entries (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  skin_feel  TEXT,
  notes      TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS journal_user_idx ON journal_entries(user_id, entry_date DESC);

CREATE TABLE IF NOT EXISTS routine_checks (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  check_date DATE NOT NULL,
  step_key   TEXT NOT NULL,
  done       BOOLEAN NOT NULL DEFAULT true,
  PRIMARY KEY (user_id, check_date, step_key)
);

-- Saved products, saved looks and wishlist
CREATE TABLE IF NOT EXISTS saved_items (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('product','look','wishlist')),
  source     TEXT,               -- 'products' | 'pakistani_products' | 'look'
  ref_id     BIGINT,
  label      TEXT NOT NULL,
  data       JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS saved_user_idx ON saved_items(user_id, kind);
CREATE UNIQUE INDEX IF NOT EXISTS saved_unique_ref ON saved_items(user_id, kind, source, ref_id) WHERE ref_id IS NOT NULL;

-- Rate limiting (chatbot + auth)
CREATE TABLE IF NOT EXISTS rate_events (
  key        TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_events_idx ON rate_events(key, created_at);
