# Auralle

**Find your shade, find your glow.** A skincare and beauty web app built with Next.js (App Router and API routes), Tailwind CSS, Neon Postgres, MediaPipe (runs in the browser), Open-Meteo and the NVIDIA API.

---

## 1. What's inside

| Page | Route | Features |
|---|---|---|
| Home | `/` | Hero, "Start Your Skin Scan" CTA, overview of all features |
| Skin Scan | `/skin-scan` | Consent screen, camera or upload, face mapping (468 landmarks), skin type estimate (photo + questionnaire), oiliness/dryness, concern report, limitations |
| Glow Routine | `/glow-routine` | Morning/night routine, concern-wise care (acne, dry, oily, sensitive), conflict checker, weather tips (Open-Meteo), daily checklist |
| Color Studio | `/color-studio` | Skin tone, undertone, seasonal palette, clothing colours, lipstick/blush/eyeshadow shades, foundation shade finder, live lipstick & blush try-on, face-shape guide, occasion looks, tutorials |
| Beauty Shelf | `/beauty-shelf` | Ingredient checker (CosIng purpose and irritants), product finder (concern + budget), comparison, Pakistani products |
| Ask Auralle | `/ask-auralle` | Chatbot (NVIDIA API), rate-limited, doesn't diagnose or prescribe |
| My Glow | `/my-glow` | Progress tracker, journal, before/after photos, saved products and looks, wishlist |
| My Beauty Profile | `/profile` | Skin, hair, makeup and budget preferences; photo consent; delete photos; delete account |

**Privacy:** face analysis runs in the browser. A photo is uploaded only when the user has turned on photo saving and taps "Save photo". Turning consent off deletes all of the user's photos, and deleting the account removes all of their data (cascade).

**Honesty:** every photo result is labelled *"Estimate, not a medical diagnosis"*. If the face model can't load, the app says so and shows no photo results. Products and ingredients come only from the database. Empty tables show empty states.

---

## 2. Run it locally (Windows PowerShell)

Requires **Node.js 20 LTS or newer** (https://nodejs.org) and **Git**.

```powershell
# 1. Go to the project folder (wherever you unzipped it)
cd "$HOME\Documents\auralle"

# 2. Create your .env from the template, then open it and paste your real values
copy .env.example .env
notepad .env

# 3. Install dependencies
npm install

# 4. Create the database tables in Neon
npm run db:migrate

# 5. Start the app and open it in your default browser
npm run dev
start http://localhost:3000
```

### Add your logo
Replace **`public/logo.png`** with your logo (a square PNG, ideally 512×512). The navbar, footer and favicon all use this file.

### Import the real data (CSV)
Put the CSV files in the `data/` folder (they are git-ignored), then run:

```powershell
npm run db:import -- ingredients data\cosing.csv
npm run db:import -- products data\openbeautyfacts.csv
npm run db:import -- skin_tones data\allShades.csv
npm run db:import -- pakistani_products data\pakistani_products.csv
```

Add `--replace` to empty a table before re-importing. Column names are matched flexibly. The importer skips title lines above the header and auto-detects comma or tab delimiters.

| Table | Source | Required column(s) |
|---|---|---|
| `ingredients` | EU **CosIng** ingredient export (data.europa.eu / ec.europa.eu CosIng) | `INCI name` (also uses `Function`, `Restriction`, `Chem/IUPAC Name / Description`) |
| `products` | **Open Beauty Facts** CSV export (world.openbeautyfacts.org/data) | `product_name` (also `code`, `brands`, `categories_en`, `ingredients_text`, `image_url`, `url`) |
| `skin_tones` | Foundation shade dataset, e.g. *The Pudding* "makeup shades" `allShades.csv` | `hex` (also `brand`, `product`, `description` as shade name). L\*a\*b\* is computed from hex |
| `pakistani_products` | Filled manually. Start from `data/pakistani_products.template.csv` | `name`, `brand` (also `price_pkr`, `category`, `ingredients_text`, `concerns`, `where_to_buy`, `url`) |

> The full Open Beauty Facts export is large. Neon's free tier has storage limits, so you may want to filter it (for example, to rows that have `ingredients_text`) before importing.

---

## 3. Push to GitHub (main branch)

Create an **empty** repo on GitHub first (no README), e.g. `auralle`. Then:

```powershell
cd "$HOME\Documents\auralle"
git init -b main
git add .
git status                      # check: .env must NOT be listed
git check-ignore .env           # should print ".env", which means it's ignored
git commit -m "Auralle: initial version"
git remote add origin https://github.com/<your-username>/auralle.git
git push -u origin main
```

`.gitignore` already excludes `.env`, `.env.*` (except `.env.example`), `node_modules`, `.next`, your CSV files and the generated `public/mediapipe` folder.

---

## 4. Deploy on Vercel

### Environment variables to add in Vercel (Project → Settings → Environment Variables)

| Name | Required | Value |
|---|---|---|
| `DATABASE_URL` | ✅ | Neon **pooled** connection string (`...-pooler...neon.tech/neondb?sslmode=require`) |
| `NVIDIA_API_KEY` | ✅ | Your key from build.nvidia.com (`nvapi-...`) |
| `NVIDIA_MODEL` | optional | Default `meta/llama-3.1-70b-instruct` |
| `CHAT_RATE_LIMIT_PER_MIN` | optional | Default `8` messages per user/IP per minute |

### Option A: Vercel dashboard
1. Go to https://vercel.com/new and import your GitHub repo `auralle`.
2. Framework preset: **Next.js** (auto-detected). Build command and output: leave the defaults.
3. Add the environment variables above.
4. Click **Deploy**.
5. Make sure you've run `npm run db:migrate` (and your imports) against the same Neon database. The local commands above already did this if your `.env` points to Neon.

### Option B: Vercel CLI
```powershell
npm i -g vercel
vercel login
vercel link
vercel env add DATABASE_URL production
vercel env add NVIDIA_API_KEY production
vercel --prod
```

Every later `git push` to `main` redeploys automatically.

---

## 5. Notes

- **MediaPipe:** the WASM runtime is copied into `public/mediapipe` on install and build, so it is served from your own domain. The face-landmarker model is loaded from Google's MediaPipe model storage when the user first scans.
- **Camera access** needs HTTPS (Vercel) or `localhost`.
- **Rate limiting** is stored in Postgres, so it works across Vercel serverless instances. It covers chat (per minute and per day) and login/sign-up.
- **Security:** bcrypt password hashing (cost 12); random session tokens stored only as SHA-256 hashes; httpOnly, SameSite=Lax cookies (Secure in production); zod validation on every API input; photo uploads checked by magic bytes and capped at 1.5 MB; security headers in `next.config.mjs`.
