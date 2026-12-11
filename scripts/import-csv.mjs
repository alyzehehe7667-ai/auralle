// Imports a real CSV/TSV (or .gz) file into one of the reference tables.
// Usage:
//   npm run db:import -- ingredients data/cosing.csv
//   npm run db:import -- products data/obf.csv.gz --require-ingredients
//   npm run db:import -- pakistani_products data/pakistani_products.csv
//   npm run db:import -- skin_tones data/allShades.csv
// Add --replace to empty the table first. Add --require-ingredients to skip rows without ingredients_text.
import "dotenv/config";
import fs from "node:fs";
import zlib from "node:zlib";
import { parse } from "csv-parse";
import pg from "pg";

const [table, file, ...flags] = process.argv.slice(2);
const replace = flags.includes("--replace");
const requireIngredients = flags.includes("--require-ingredients");

// Each target column lists the CSV header names it can come from (case/space-insensitive).
const MAPS = {
  ingredients: {
    cosing_ref: ["cosing ref no", "cosing_ref", "ref no"],
    inci_name: ["inci name", "inci_name", "name"],
    inn_name: ["inn name", "inn_name"],
    cas_no: ["cas no", "cas_no", "cas"],
    description: ["chem/iupac name / description", "description", "chem/iupac name"],
    functions: ["function", "functions"],
    restriction: ["restriction", "restrictions"],
    update_date: ["update date", "update_date"],
  },
  products: {
    code: ["code", "barcode"],
    product_name: ["product_name", "product name", "product_name_en"],
    brands: ["brands", "brand", "brands_en", "brand_owner"],
    categories: ["categories_en", "categories", "category"],
    ingredients_text: ["ingredients_text", "ingredients_text_en", "ingredients"],
    countries: ["countries_en", "countries"],
    quantity: ["quantity"],
    image_url: ["image_url", "image_front_url"],
    url: ["url"],
    price: ["price"],
    currency: ["currency"],
  },
  pakistani_products: {
    name: ["name", "product_name", "product"],
    brand: ["brand", "brands"],
    category: ["category"],
    price_pkr: ["price_pkr", "price (pkr)", "price"],
    size: ["size", "quantity"],
    ingredients_text: ["ingredients_text", "ingredients"],
    concerns: ["concerns", "concern"],
    skin_types: ["skin_types", "skin type", "skin_type"],
    where_to_buy: ["where_to_buy", "retailer", "store"],
    url: ["url", "link"],
    image_url: ["image_url", "image"],
  },
  skin_tones: {
    brand: ["brand"],
    product: ["product", "product_name"],
    shade_name: ["shade_name", "shade", "description", "specific", "name"],
    hex: ["hex", "hex_code", "color"],
    lightness: ["lightness", "l", "l*"],
    undertone: ["undertone"],
    source: ["source"],
    image_url: ["image_url", "imgsrc", "img_src", "image"],
    url: ["url", "link"],
  },
  makeup_shades: {
    brand: ["brand", "brands"],
    product: ["product", "product_name"],
    shade_name: ["shade_name", "shade", "name"],
    category: ["category", "type"],
    hex: ["hex", "hex_code", "color", "colour"],
    finish: ["finish"],
    undertone: ["undertone"],
    source: ["source"],
  },
};
const REQUIRED = {
  ingredients: ["inci_name"],
  products: ["product_name"],
  pakistani_products: ["name", "brand"],
  skin_tones: ["hex"],
  makeup_shades: ["brand", "shade_name", "category", "hex"],
};

if (!MAPS[table] || !file) {
  console.error("Usage: npm run db:import -- <ingredients|products|pakistani_products|skin_tones|makeup_shades> <file.csv[.gz]> [--replace] [--require-ingredients]");
  process.exit(1);
}
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set."); process.exit(1); }
if (!fs.existsSync(file)) { console.error(`File not found: ${file}`); process.exit(1); }

const isGz = file.toLowerCase().endsWith(".gz");
const norm = (s) => String(s ?? "").replace(/^﻿/, "").trim().toLowerCase();

// Read only the first ~200 KB (supports .gz) to auto-detect comma vs tab delimiter.
async function readSampleText(filePath) {
  const src = isGz ? fs.createReadStream(filePath).pipe(zlib.createGunzip()) : fs.createReadStream(filePath, { start: 0, end: 200_000 });
  let text = "";
  for await (const chunk of src) {
    text += chunk.toString("utf8");
    if (text.length >= 200_000) {
      src.destroy();
      break;
    }
  }
  return text.slice(0, 200_000);
}

const head = (await readSampleText(file)).split(/\r?\n/).slice(0, 30);
const tabs = Math.max(...head.map((l) => l.split("\t").length));
const commas = Math.max(...head.map((l) => l.split(",").length));
const delimiter = tabs > commas ? "\t" : ",";

// sRGB hex -> CIELAB (D65)
function hexToLab(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const X = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047;
  const Y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  const Z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return { L: 116 * f(Y) - 16, a: 500 * (f(X) - f(Y)), b: 200 * (f(Y) - f(Z)) };
}

const ssl = /sslmode=disable|localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false };
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl });
await client.connect();
if (replace) { await client.query(`TRUNCATE ${table} RESTART IDENTITY`); console.log(`Emptied ${table}.`); }

const map = MAPS[table];
let colIndex = null;
let headerCount = 0;
let scanned = 0;
let batch = [];
let inserted = 0, skipped = 0;
const cols = table === "skin_tones" ? [...Object.keys(map), "lab_a", "lab_b"] : Object.keys(map);

async function flush() {
  if (!batch.length) return;
  const values = [];
  const rowsSql = batch.map((row, i) => {
    row.forEach((v) => values.push(v));
    return "(" + row.map((_, j) => `$${i * cols.length + j + 1}`).join(",") + ")";
  });
  const conflict = table === "products" ? " ON CONFLICT (code) DO NOTHING" : "";
  const res = await client.query(`INSERT INTO ${table} (${cols.join(",")}) VALUES ${rowsSql.join(",")}${conflict}`, values);
  inserted += res.rowCount; skipped += batch.length - res.rowCount;
  if (inserted > 0 && inserted % 5000 < 500) console.log(`...${inserted} rows inserted so far`);
  batch = [];
}

const input = isGz ? fs.createReadStream(file).pipe(zlib.createGunzip()) : fs.createReadStream(file);
const parser = input.pipe(parse({ delimiter, relax_quotes: true, relax_column_count: true, skip_empty_lines: true, quote: delimiter === "\t" ? false : '"' }));
for await (const record of parser) {
  if (!colIndex) {
    const headers = record.map(norm);
    colIndex = {};
    for (const [col, names] of Object.entries(map)) colIndex[col] = headers.findIndex((h) => names.includes(h));
    const missing = REQUIRED[table].filter((c) => colIndex[c] < 0);
    if (missing.length) {
      // Not the header row yet (title/preamble line) — keep looking for up to 30 rows
      colIndex = null;
      if (++scanned >= 30) { console.error(`Could not find a header row with: ${REQUIRED[table].join(", ")}. Last row seen: ${headers.join(" | ")}`); process.exit(1); }
    } else {
      headerCount = headers.length;
    }
    continue;
  }
  if (delimiter === "\t" && record.length !== headerCount) { skipped++; continue; }
  const obj = {};
  for (const col of Object.keys(map)) {
    const idx = colIndex[col];
    const v = idx >= 0 ? String(record[idx] ?? "").trim() : "";
    obj[col] = v === "" || v.toLowerCase() === "null" ? null : v;
  }
  if (REQUIRED[table].some((c) => !obj[c])) { skipped++; continue; }
  if (requireIngredients && "ingredients_text" in obj && !obj.ingredients_text) { skipped++; continue; }
  if ("price" in obj && obj.price) obj.price = Number(String(obj.price).replace(/[^0-9.]/g, "")) || null;
  if ("price_pkr" in obj && obj.price_pkr) obj.price_pkr = Number(String(obj.price_pkr).replace(/[^0-9.]/g, "")) || null;
  if (table === "skin_tones") {
    obj.hex = obj.hex.startsWith("#") ? obj.hex : `#${obj.hex}`;
    const lab = hexToLab(obj.hex);
    if (!lab) { skipped++; continue; }
    obj.lightness = lab.L; obj.lab_a = lab.a; obj.lab_b = lab.b;
    if (!obj.undertone) {
      const desc = (obj.shade_name ?? "").toLowerCase();
      if (/\bolive\b/.test(desc)) obj.undertone = "olive";
      else if (/\b(warm|golden|peach|yellow)\b/.test(desc)) obj.undertone = "warm";
      else if (/\b(cool|pink|rosy|blue)\b/.test(desc)) obj.undertone = "cool";
      else if (/\bneutral\b/.test(desc)) obj.undertone = "neutral";
      else {
        const h = (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
        obj.undertone = h >= 62 && lab.a < 10 ? "olive" : h >= 56 ? "warm" : h <= 46 ? "cool" : "neutral";
      }
    }
  }
  if (table === "makeup_shades") {
    const rawHex = String(obj.hex).trim();
    const m = /^#?([0-9a-f]{6})$/i.exec(rawHex);
    if (!m) { skipped++; continue; }
    obj.hex = `#${m[1].toUpperCase()}`;
    const cat = String(obj.category).trim().toLowerCase();
    const normCat = /lip/.test(cat) ? "lipstick" : /blush|cheek/.test(cat) ? "blush" : /found|base|tint/.test(cat) ? "foundation" : /eye|shadow/.test(cat) ? "eyeshadow" : cat;
    if (!["lipstick", "blush", "foundation", "eyeshadow"].includes(normCat)) { skipped++; continue; }
    obj.category = normCat;
  }
  batch.push(cols.map((c) => obj[c] ?? null));
  if (batch.length >= 500) await flush();
}
await flush();
await client.end();
console.log(`Imported ${inserted} rows into ${table} (${skipped} skipped).`);
