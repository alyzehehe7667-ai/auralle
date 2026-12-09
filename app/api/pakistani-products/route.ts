import { handle, json, HttpError } from "@/lib/api";
import { query, tableHasRows } from "@/lib/db";
import { EXCLUDE_VINCE_HAIR_DYE_PK_SQL } from "@/lib/product-filters";

export const dynamic = "force-dynamic";

export const GET = handle(async (req: Request) => {
  if (!(await tableHasRows("pakistani_products"))) return json({ hasData: false, items: [], categories: [] });
  const sp = new URL(req.url).searchParams;
  const category = (sp.get("category") ?? "").slice(0, 60);
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const page = Math.max(0, Math.min(50, Number(sp.get("page") ?? 0) || 0));
  if (/[<>]/.test(category + q)) throw new HttpError(400, "Invalid search.");
  const params: unknown[] = [];
  const where: string[] = [EXCLUDE_VINCE_HAIR_DYE_PK_SQL];
  if (category) { params.push(category); where.push(`category = $${params.length}`); }
  if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR brand ILIKE $${params.length})`); }
  params.push(30, page * 30);
  const items = await query(
    `SELECT id, name, brand, category, price_pkr::float AS price_pkr, size, ingredients_text, concerns, skin_types, where_to_buy, url, image_url
     FROM pakistani_products WHERE ${where.join(" AND ")} ORDER BY brand, name LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const categories = await query<{ category: string }>(
    `SELECT DISTINCT category FROM pakistani_products WHERE ${EXCLUDE_VINCE_HAIR_DYE_PK_SQL} AND category IS NOT NULL ORDER BY category`
  );
  return json({ hasData: true, items, categories: categories.map((c) => c.category) });
});
