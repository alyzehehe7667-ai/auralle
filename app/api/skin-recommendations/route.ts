import { handle, json } from "@/lib/api";
import { query, tableHasRows } from "@/lib/db";
import { CONCERN_KEYWORDS } from "@/lib/beauty-data";
import { EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL } from "@/lib/product-filters";

export const dynamic = "force-dynamic";

type SlotKey = "cleanser" | "serum" | "moisturizer" | "sunscreen";

type DbProd = {
  id: number;
  name: string;
  brand: string | null;
  category: string | null;
  ingredients_text: string | null;
  price: number | null;
  currency: string | null;
  image_url: string | null;
  url: string | null;
  quantity: string | null;
};

const SLOT_PATTERNS: Record<SlotKey, { label: string; sql: string; fallbackIngredients: Record<string, string> }> = {
  cleanser: {
    label: "Cleanser",
    sql: `(coalesce(categories,'') ~* '(cleanser|face.?wash|washing|cleansing)' OR coalesce(product_name,'') ~* '(cleanser|face\\s*wash|cleansing)')`,
    fallbackIngredients: {
      oily: "Gentle low-pH gel cleanser with glycerin or salicylic acid",
      dry: "Non-foaming milky or cream cleanser with glycerin and ceramides",
      sensitive: "Fragrance-free gentle cleanser with panthenol or oat",
      default: "Gentle pH-balanced cleanser without harsh sulfates",
    },
  },
  serum: {
    label: "Serum / Treatment",
    sql: `(coalesce(categories,'') ~* '(serum|treatment|essence|toner|exfoliant|ampoule)' OR coalesce(product_name,'') ~* '(serum|essence|toner|exfoliant|bha|aha|ampoule|treatment|dew\\s*drops|cicapair|glazing\\s*milk)')`,
    fallbackIngredients: {
      acne: "Salicylic acid (BHA), niacinamide, or azelaic acid",
      pigmentation: "Vitamin C, niacinamide, azelaic acid, or alpha arbutin",
      dry: "Hyaluronic acid, glycerin, panthenol, or centella",
      sensitive: "Centella asiatica, panthenol, azelaic acid, or ceramides",
      default: "Niacinamide, hyaluronic acid, or gentle antioxidant serum",
    },
  },
  moisturizer: {
    label: "Moisturizer",
    sql: `(coalesce(categories,'') ~* '(moisturiz|cream|lotion|mask|balm)' OR coalesce(product_name,'') ~* '(moisturiz|cream|aqua\\s*bomb|jet\\s*lag|protini|lotion)')`,
    fallbackIngredients: {
      oily: "Oil-free, non-comedogenic gel moisturizer with niacinamide or hyaluronic acid",
      dry: "Barrier cream with ceramides, squalane, glycerin, and panthenol",
      sensitive: "Fragrance-free soothing moisturizer with ceramides and centella",
      default: "Non-comedogenic barrier moisturizer with ceramides and glycerin",
    },
  },
  sunscreen: {
    label: "Sunscreen",
    sql: `(coalesce(categories,'') ~* '(sunscreen|spf|sun\\s*care|uv)' OR coalesce(product_name,'') ~* '(sunscreen|spf|sun\\s*block|uv\\s*defense|relief\\s*sun)')`,
    fallbackIngredients: {
      oily: "Lightweight fluid or gel broad-spectrum SPF 30–50, non-comedogenic",
      sensitive: "Fragrance-free mineral or gentle sensitive-skin SPF 30–50",
      default: "Daily broad-spectrum sunscreen SPF 30–50",
    },
  },
};

const CSV_REQUIRED_COLUMNS = [
  "brand",
  "product_name",
  "category",
  "ingredients_text",
  "price",
  "url",
  "image_url",
  "retailer",
];

function scoreProduct(p: DbProd, concernKeys: string[], skinType: string) {
  const ing = (p.ingredients_text ?? "").toLowerCase();
  const matched: string[] = [];
  let score = 0;

  for (const ck of concernKeys) {
    const def = CONCERN_KEYWORDS[ck];
    if (!def) continue;
    for (const kw of def.include) {
      if (ing.includes(kw) && !matched.includes(kw)) {
        matched.push(kw);
        score += 3;
      }
    }
    if (def.exclude) {
      for (const ex of def.exclude) {
        if (ing.includes(ex)) score -= 4;
      }
    }
  }

  if (skinType === "sensitive" && /(parfum|fragrance|alcohol denat)/.test(ing)) score -= 5;
  if (skinType === "oily" && /(niacinamide|salicylic|zinc|aqua|gel)/.test(ing + " " + p.name.toLowerCase())) score += 2;
  if (skinType === "dry" && /(hyaluronic|ceramide|squalane|glycerin|dewy|cream)/.test(ing + " " + p.name.toLowerCase())) score += 2;
  if (p.image_url) score += 1;

  return { score, matched: matched.slice(0, 3) };
}

function buildReason(slot: SlotKey, matched: string[], skinType: string, concernKeys: string[]) {
  if (matched.length) {
    return `Contains ${matched.join(", ")} — well-suited for ${skinType} skin${concernKeys.length ? ` and ${concernKeys.slice(0, 2).join(" / ")} care` : ""}.`;
  }
  const map: Record<SlotKey, string> = {
    cleanser: `Gentle cleansing option suitable for ${skinType} skin without harsh stripping.`,
    serum: `Targeted treatment step supporting hydration and clarity for ${skinType} skin.`,
    moisturizer: `Helps lock in moisture and support a healthy skin barrier for ${skinType} skin.`,
    sunscreen: `Daily UV protection — essential for preventing irritation and dark marks.`,
  };
  return map[slot];
}

export const GET = handle(async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const skinType = (sp.get("skinType") ?? "normal").toLowerCase().slice(0, 20);
  const rawConcerns = (sp.get("concerns") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s in CONCERN_KEYWORDS);

  const concernKeys = rawConcerns.length ? rawConcerns : [skinType === "oily" ? "oily" : skinType === "dry" ? "dry" : "sensitive"];
  const hasProducts = await tableHasRows("products");

  // Match ONLY Sephora products already present in the database (never scrape, never invent)
  const sephoraWhere = `(
    coalesce(url, '') ILIKE '%sephora%'
    OR coalesce(categories, '') ILIKE '%sephora%'
    OR coalesce(code, '') LIKE 'sephskin:%'
  ) AND ${EXCLUDE_VINCE_HAIR_DYE_GLOBAL_SQL}
    AND NOT (coalesce(categories, '') ~* '(lipstick|blush|foundation|concealer|bronzer|eyeshadow|lip\\s*oil|lip\\s*gloss)')`;

  const slots: Record<
    SlotKey,
    {
      label: string;
      product: (DbProd & { source: "products"; reason: string; matched: string[]; retailer: string }) | null;
      fallbackIngredientGuide: string;
    }
  > = {} as never;

  let foundCount = 0;

  for (const slot of ["cleanser", "serum", "moisturizer", "sunscreen"] as SlotKey[]) {
    const def = SLOT_PATTERNS[slot];
    const fallbackIngredientGuide =
      def.fallbackIngredients[concernKeys[0]] ??
      def.fallbackIngredients[skinType] ??
      def.fallbackIngredients.default;

    if (!hasProducts) {
      slots[slot] = { label: def.label, product: null, fallbackIngredientGuide };
      continue;
    }

    const rows = await query<DbProd>(
      `SELECT id, product_name AS name, brands AS brand, categories AS category,
              ingredients_text, price::float AS price, currency, image_url, url, quantity
       FROM products
       WHERE ${sephoraWhere} AND ${def.sql}
       LIMIT 30`
    );

    if (!rows.length) {
      slots[slot] = { label: def.label, product: null, fallbackIngredientGuide };
      continue;
    }

    const ranked = rows
      .map((r) => ({ row: r, ...scoreProduct(r, concernKeys, skinType) }))
      .sort((a, b) => b.score - a.score);

    const best = ranked[0];
    foundCount++;
    slots[slot] = {
      label: def.label,
      product: {
        ...best.row,
        source: "products",
        retailer: "Sephora",
        matched: best.matched,
        reason: buildReason(slot, best.matched, skinType, concernKeys),
      },
      fallbackIngredientGuide,
    };
  }

  return json({
    hasSephoraProducts: foundCount > 0,
    foundCount,
    slots,
    csvColumns: CSV_REQUIRED_COLUMNS,
    disclaimer: "Suggestions are general, not medical advice. Patch test new products.",
  });
});
