-- Allow saving routines in saved_items and speed up international shade filtering
ALTER TABLE saved_items DROP CONSTRAINT IF EXISTS saved_items_kind_check;
ALTER TABLE saved_items ADD CONSTRAINT saved_items_kind_check CHECK (kind IN ('product','look','wishlist','routine'));

CREATE INDEX IF NOT EXISTS skin_tones_brand_idx ON skin_tones (lower(brand));
CREATE INDEX IF NOT EXISTS skin_tones_undertone_idx ON skin_tones (undertone);
