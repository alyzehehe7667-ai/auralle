import { handle, json, HttpError } from "@/lib/api";
import { query, tableHasRows } from "@/lib/db";
import { BUDGETS, CONCERN_KEYWORDS, type Budget } from "@/lib/beauty-data";

export const dynamic = "force-dynamic";

type Row = {
  id: number; source: "products" | "pakistani_products"; name: string; brand: string | null; category: string | null;
  ingredients_text: string | null; price: number | null; currency: string | null; image_url: string | null; url: string | null; extra: string | null;
};

const BASE_GLOBAL = `SELECT id, 'products' AS source, product_name AS name, brands AS brand, categories AS category, ingredients_text,
  price::float AS price, currency, image_url, url, countries AS extra FROM products`;
const BASE_PK = `SELECT id, 'pakistani_products' AS source, name, brand, category, ingredients_text,
  price_pkr::float AS price, 'PKR' AS currency, image_url, url, where_to_buy AS extra FROM pakistani_products`;

function matched(text: string | null, concern: string | null) {
  if (!text || !concern || !CONCERN_KEYWORDS[concern]) return [];
  const t = text.toLowerCase();
  return CONCERN_KEYWORDS[concern].include.filter((k) => t.includes(k));
}

export const GET = handle(async (req: Request) => {
  const sp = new URL(req.url).searchParams;

  // Comparison: ?ids=products:12,pakistani_products:3
  const ids = sp.get("ids");
  if (ids) {
    const parts = ids.split(",").slice(0, 3).map((p) => p.split(":"));
    const items: Row[] = [];
    for (const [src, id] of parts) {
      if (!/^\d{1,15}$/.test(id ?? "")) throw new HttpError(400, "Invalid product id.");
      if (src === "products") items.push(...(await query<Row>(`${BASE_GLOBAL} WHERE id = $1`, [id])));
      else if (src === "pakistani_products") items.push(...(await query<Row>(`${BASE_PK} WHERE id = $1`, [id])));
      else throw new HttpError(400, "Invalid product source.");
    }
    return json({ items });
  }

  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const concern = sp.get("concern");
  const budget = sp.get("budget") as Budget | null;
  const scope = sp.get("scope") ?? "all"; // all | global | pk
  const category = (sp.get("category") ?? "").trim().toLowerCase().slice(0, 30);
  const page = Math.max(0, Math.min(50, Number(sp.get("page") ?? 0) || 0));
  if (concern && !CONCERN_KEYWORDS[concern]) throw new HttpError(400, "Unknown concern.");
  if (budget && !BUDGETS[budget]) throw new HttpError(400, "Unknown budget.");

  const [hasGlobal, hasPk] = await Promise.all([tableHasRows("products"), tableHasRows("pakistani_products")]);

  const build = (base: string, nameCol: string, brandCol: string, priceCol: string, catCol: string, hasConcernsCol: boolean) => {
    const where: string[] = [];
    const params: unknown[] = [];
    if (q) {
      params.push(`%${q}%`);
      where.push(`(${nameCol} ILIKE $${params.length} OR ${brandCol} ILIKE $${params.length})`);
    }
    if (category === "makeup") {
      where.push(`(${catCol} ILIKE ANY($${params.length + 1}) OR ${nameCol} ILIKE ANY($${params.length + 1}))`);
      params.push(["%makeup%", "%lipstick%", "%foundation%", "%blush%", "%mascara%", "%eyeshadow%", "%concealer%", "%lip gloss%"]);
    } else if (category) {
      params.push(`%${category}%`);
      where.push(`(${catCol} ILIKE $${params.length} OR ${nameCol} ILIKE $${params.length})`);
    }
    if (concern) {
      const c = CONCERN_KEYWORDS[concern];
      params.push(c.include.map((k) => `%${k}%`));
      if (hasConcernsCol) {
        params.push(`%${concern}%`);
        where.push(`(ingredients_text ILIKE ANY($${params.length - 1}) OR concerns ILIKE $${params.length})`);
      } else {
        where.push(`ingredients_text ILIKE ANY($${params.length})`);
      }
      if (c.exclude?.length) {
        params.push(c.exclude.map((k) => `%${k}%`));
        where.push(`NOT (ingredients_text ILIKE ANY($${params.length}))`);
      }
    }
    if (budget) {
      const tiers = Object.keys(BUDGETS) as Budget[];
      const idx = tiers.indexOf(budget);
      const min = idx > 0 ? BUDGETS[tiers[idx - 1]].max : 0;
      const max = BUDGETS[budget].max;
      params.push(min);
      where.push(`${priceCol} >= $${params.length}`);
      if (Number.isFinite(max)) {
        params.push(max);
        where.push(`${priceCol} < $${params.length}`);
      }
    }
    if (!where.length) where.push("TRUE");
    params.push(24, page * 24);
    return { sql: `${base} WHERE ${where.join(" AND ")} ORDER BY (image_url IS NULL), ${nameCol} LIMIT $${params.length - 1} OFFSET $${params.length}`, params };
  };

  let items: Row[] = [];
  if (hasPk && scope !== "global") {
    const b = build(BASE_PK, "name", "brand", "price_pkr", "category", true);
    items = items.concat(await query<Row>(b.sql, b.params));
  }
  // Open Beauty Facts has no prices, so a budget filter cannot apply to it.
  if (hasGlobal && scope !== "pk" && !budget) {
    const b = build(BASE_GLOBAL, "product_name", "brands", "price", "categories", false);
    items = items.concat(await query<Row>(b.sql, b.params));
  }
  return json({
    hasGlobal,
    hasPk,
    budgetNote: budget ? "Budget filtering uses prices from the Pakistani products list. Open Beauty Facts doesn't include prices." : null,
    items: items.map((i) => ({ ...i, matched: matched(i.ingredients_text, concern) })),
  });
});
