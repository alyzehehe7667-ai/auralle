-- Add admin role on users and real image/product links on skin_tones
ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin'));
ALTER TABLE skin_tones ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE skin_tones ADD COLUMN IF NOT EXISTS url TEXT;
