import { handle, json, HttpError } from "@/lib/api";
import { query, tableHasRows } from "@/lib/db";
import { BUDGETS, CONCERN_KEYWORDS, type Budget } from "@/lib/beauty-data";
import {
  CURATED_LUXURY_SQL,
  EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL,
  EXCLUDE_VINCE_HAIR_DYE_PK_SQL,
  KOREAN_SKINCARE_SQL,
  LUXURY_MAKEUP_SQL,
  SEPHORA_SKINCARE_SQL,
} from "@/lib/product-filters";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  source: "products" | "pakistani_products";
  name: string;
  brand: string | null;
  category: string | null;
  ingredients_text: string | null;
  price: number | null;
  currency: string | null;
  image_url: string | null;
  url: string | null;
  extra: string | null;
  is_luxury?: boolean;
  collection?: "luxury" | "sephskin" | "kbeauty" | null;
};

const BASE_GLOBAL = `SELECT id, 'products' AS source, product_name AS name, brands AS brand, categories AS category, ingredients_text,
  price::float AS price, currency, image_url, url, coalesce(quantity, countries) AS extra,
  (coalesce(code, '') LIKE 'lux:%') AS is_luxury,
  CASE
    WHEN coalesce(code, '') LIKE 'kbeauty:%' THEN 'kbeauty'
    WHEN coalesce(code, '') LIKE 'sephskin:%' THEN 'sephskin'
    WHEN coalesce(code, '') LIKE 'lux:%' THEN 'luxury'
    ELSE NULL
  END AS collection FROM products`;
const BASE_PK = `SELECT id, 'pakistani_products' AS source, name, brand, category, ingredients_text,
  price_pkr::float AS price, 'PKR' AS currency, image_url, url, coalesce(size, where_to_buy) AS extra,
  false AS is_luxury, NULL AS collection FROM pakistani_products`;

const LUXURY_ORDER_SQL = `CASE
  WHEN lower(coalesce(brands,'')) LIKE '%dior%' THEN 1
  WHEN lower(coalesce(brands,'')) LIKE '%chanel%' THEN 2
  WHEN lower(coalesce(brands,'')) LIKE '%rhode%' THEN 3
  WHEN lower(coalesce(brands,'')) LIKE '%rare beauty%' THEN 4
  WHEN lower(coalesce(brands,'')) LIKE '%charlotte tilbury%' THEN 5
  WHEN lower(coalesce(brands,'')) LIKE '%yves saint laurent%' THEN 6
  WHEN lower(coalesce(brands,'')) LIKE '%armani%' THEN 7
  WHEN lower(coalesce(brands,'')) LIKE '%fenty%' THEN 8
  WHEN lower(coalesce(brands,'')) LIKE '%nars%' THEN 9
  WHEN lower(coalesce(brands,'')) LIKE '%huda%' THEN 10
  WHEN lower(coalesce(brands,'')) LIKE '%hourglass%' THEN 11
  WHEN lower(coalesce(brands,'')) LIKE '%est%' THEN 12
  WHEN lower(coalesce(brands,'')) LIKE '%tom ford%' THEN 13
  WHEN lower(coalesce(brands,'')) LIKE '%lanc%' THEN 14
  WHEN lower(coalesce(brands,'')) LIKE '%pat mcgrath%' THEN 15
  ELSE 20
END`;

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
      if (src === "products") items.push(...(await query<Row>(`${BASE_GLOBAL} WHERE id = $1 AND ${EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL}`, [id])));
      else if (src === "pakistani_products") items.push(...(await query<Row>(`${BASE_PK} WHERE id = $1 AND ${EXCLUDE_VINCE_HAIR_DYE_PK_SQL}`, [id])));
      else throw new HttpError(400, "Invalid product source.");
    }
    return json({ items });
  }

  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const brand = (sp.get("brand") ?? "").trim().slice(0, 60);
  const concern = sp.get("concern");
  const budget = sp.get("budget") as Budget | null;
  const scope = sp.get("scope") ?? "all"; // all | global | pk | intl_makeup
  const category = (sp.get("category") ?? "").trim().toLowerCase().slice(0, 30);
  const page = Math.max(0, Math.min(50, Number(sp.get("page") ?? 0) || 0));
  if (concern && !CONCERN_KEYWORDS[concern]) throw new HttpError(400, "Unknown concern.");
  if (budget && !BUDGETS[budget]) throw new HttpError(400, "Unknown budget.");

  const [hasGlobal, hasPk] = await Promise.all([tableHasRows("products"), tableHasRows("pakistani_products")]);

  const build = (
    base: string,
    nameCol: string,
    brandCol: string,
    priceCol: string,
    catCol: string,
    hasConcernsCol: boolean,
    extraWhere: string[] = [],
    orderSql?: string,
    limit = 24
  ) => {
    const where: string[] = [...extraWhere];
    const params: unknown[] = [];
    if (q) {
      params.push(`%${q}%`);
      where.push(`(${nameCol} ILIKE $${params.length} OR ${brandCol} ILIKE $${params.length})`);
    }
    if (brand) {
      params.push(`%${brand}%`);
      where.push(`${brandCol} ILIKE $${params.length}`);
    }
    if (category === "makeup") {
      where.push(`(${catCol} ILIKE ANY($${params.length + 1}) OR ${nameCol} ILIKE ANY($${params.length + 1}))`);
      params.push(["%makeup%", "%lipstick%", "%lip%", "%foundation%", "%blush%", "%mascara%", "%eyeshadow%", "%concealer%", "%bronzer%", "%powder%", "%highlighter%", "%palette%", "%rouge%"]);
    } else if (category === "lips") {
      where.push(`(${catCol} ILIKE ANY($${params.length + 1}) OR ${nameCol} ILIKE ANY($${params.length + 1}))`);
      params.push(["%lip%", "%rouge%"]);
    } else if (category === "cheeks") {
      where.push(`(${catCol} ILIKE ANY($${params.length + 1}) OR ${nameCol} ILIKE ANY($${params.length + 1}))`);
      params.push(["%blush%", "%cheek%", "%bronzer%", "%highlighter%"]);
    } else if (category === "face") {
      where.push(`(${catCol} ILIKE ANY($${params.length + 1}) OR ${nameCol} ILIKE ANY($${params.length + 1}))`);
      params.push(["%foundation%", "%concealer%", "%powder%", "%tinted%", "%skin tint%", "%flawless%", "%essence%"]);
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
    params.push(limit, page * limit);
    const order = orderSql ?? `(image_url IS NULL), ${nameCol}`;
    return {
      sql: `${base} WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    };
  };

  let items: Row[] = [];
  if (scope === "sephora_skincare") {
    if (hasGlobal && !budget) {
      const b = build(
        BASE_GLOBAL,
        "product_name",
        "brands",
        "price",
        "categories",
        false,
        [EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL, SEPHORA_SKINCARE_SQL],
        `(coalesce(code,'') NOT LIKE 'sephskin:%'), brands, product_name`,
        40
      );
      items = items.concat(await query<Row>(b.sql, b.params));
    }
  } else if (scope === "korean_skincare") {
    if (hasGlobal && !budget) {
      const b = build(
        BASE_GLOBAL,
        "product_name",
        "brands",
        "price",
        "categories",
        false,
        [EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL, KOREAN_SKINCARE_SQL],
        `brands, product_name`,
        40
      );
      items = items.concat(await query<Row>(b.sql, b.params));
    }
  } else if (scope === "intl_makeup") {
    if (hasGlobal && !budget) {
      // Show crisp verified studio luxury packshots by default (no blurry OBF phone photos);
      // include broader luxury matches only when searching with a custom query.
      const luxFilter = q ? LUXURY_MAKEUP_SQL : CURATED_LUXURY_SQL;
      const b = build(
        BASE_GLOBAL,
        "product_name",
        "brands",
        "price",
        "categories",
        false,
        [EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL, luxFilter],
        `(coalesce(code,'') NOT LIKE 'lux:%'), ${LUXURY_ORDER_SQL}, (image_url IS NULL), product_name`,
        40
      );
      items = items.concat(await query<Row>(b.sql, b.params));
    }
  } else {
    if (hasGlobal && scope !== "pk" && !budget) {
      const b = build(
        BASE_GLOBAL,
        "product_name",
        "brands",
        "price",
        "categories",
        false,
        [EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL],
        `CASE WHEN coalesce(code,'') LIKE 'sephskin:%' THEN 0 WHEN coalesce(code,'') LIKE 'kbeauty:%' THEN 1 WHEN coalesce(code,'') LIKE 'lux:%' THEN 2 ELSE 3 END, ${LUXURY_ORDER_SQL}, (image_url IS NULL), product_name`,
        scope === "global" ? 24 : 16
      );
      items = items.concat(await query<Row>(b.sql, b.params));
    }
    if (hasPk && scope !== "global") {
      const b = build(
        BASE_PK,
        "name",
        "brand",
        "price_pkr",
        "category",
        true,
        [EXCLUDE_VINCE_HAIR_DYE_PK_SQL],
        "(image_url IS NULL), name",
        scope === "pk" ? 24 : 12
      );
      items = items.concat(await query<Row>(b.sql, b.params));
    }
  }

  return json({
    hasGlobal,
    hasPk,
    budgetNote: budget ? "Budget filtering uses PKR prices from the Pakistani products list." : null,
    items: items.map((i) => ({ ...i, matched: matched(i.ingredients_text, concern) })),
  });
});
