-- Reference data imported from real CSV files (see scripts/import-csv.mjs)

-- EU CosIng ingredient inventory
CREATE TABLE IF NOT EXISTS ingredients (
  id           BIGSERIAL PRIMARY KEY,
  cosing_ref   TEXT,
  inci_name    TEXT NOT NULL,
  inn_name     TEXT,
  cas_no       TEXT,
  description  TEXT,
  functions    TEXT,
  restriction  TEXT,
  update_date  TEXT
);
CREATE INDEX IF NOT EXISTS ingredients_inci_lower_idx ON ingredients (lower(inci_name));

-- Open Beauty Facts products
CREATE TABLE IF NOT EXISTS products (
  id               BIGSERIAL PRIMARY KEY,
  code             TEXT UNIQUE,
  product_name     TEXT NOT NULL,
  brands           TEXT,
  categories       TEXT,
  ingredients_text TEXT,
  countries        TEXT,
  quantity         TEXT,
  image_url        TEXT,
  url              TEXT,
  price            NUMERIC(12,2),  -- Open Beauty Facts has no prices; stays NULL unless you add them
  currency         TEXT
);
CREATE INDEX IF NOT EXISTS products_name_idx ON products (lower(product_name));

-- Pakistani products (filled manually)
CREATE TABLE IF NOT EXISTS pakistani_products (
  id               BIGSERIAL PRIMARY KEY,
  name             TEXT NOT NULL,
  brand            TEXT NOT NULL,
  category         TEXT,
  price_pkr        NUMERIC(12,2),
  size             TEXT,
  ingredients_text TEXT,
  concerns         TEXT,   -- comma separated: acne, dry, oily, sensitive, pigmentation...
  skin_types       TEXT,   -- comma separated
  where_to_buy     TEXT,
  url              TEXT,
  image_url        TEXT
);

-- Foundation / skin-tone shade data (e.g. brand shade datasets)
CREATE TABLE IF NOT EXISTS skin_tones (
  id         BIGSERIAL PRIMARY KEY,
  brand      TEXT,
  product    TEXT,
  shade_name TEXT,
  hex        TEXT NOT NULL,
  lightness  REAL,        -- CIELAB L* (computed from hex when missing)
  lab_a      REAL,
  lab_b      REAL,
  undertone  TEXT,
  source     TEXT
);
