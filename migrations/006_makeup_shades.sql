-- Brand makeup shades table for user-imported shade swatches & Virtual Try-On.
-- No invented shades are seeded here; populate with `npm run db:import -- makeup_shades <file.csv>`.
CREATE TABLE IF NOT EXISTS makeup_shades (
  id         BIGSERIAL PRIMARY KEY,
  brand      TEXT NOT NULL,
  product    TEXT,
  shade_name TEXT NOT NULL,
  category   TEXT NOT NULL CHECK (category IN ('lipstick', 'blush', 'foundation', 'eyeshadow')),
  hex        TEXT NOT NULL,
  finish     TEXT,
  undertone  TEXT,
  source     TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS makeup_shades_brand_idx ON makeup_shades (lower(brand));
CREATE INDEX IF NOT EXISTS makeup_shades_category_idx ON makeup_shades (category);
