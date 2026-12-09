import { z } from "zod";
import { handle, json, parseBody, requireAdmin, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const imageUrlSchema = z
  .string()
  .trim()
  .max(400)
  .refine((v) => !v || v.startsWith("/api/product-images/") || /^https?:\/\//i.test(v), "Invalid image URL")
  .optional()
  .or(z.literal(""));

const productFields = {
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().min(2).max(80),
  category: z.string().trim().max(60).optional(),
  price_pkr: z.number().positive().max(250000).nullable().optional(),
  size: z.string().trim().max(40).optional(),
  description: z.string().trim().max(1500).optional(),
  usage_instructions: z.string().trim().max(1000).optional(),
  ingredients_text: z.string().trim().max(3000).optional(),
  concerns: z.string().trim().max(240).optional(),
  skin_types: z.string().trim().max(160).optional(),
  where_to_buy: z.string().trim().max(160).optional(),
  url: z.string().trim().url().max(300).optional().or(z.literal("")),
  image_url: imageUrlSchema,
};

const createProductSchema = z.object(productFields);
const updateProductSchema = z.object({ id: z.number().int().positive(), ...productFields });

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const scope = sp.get("scope") ?? "pk"; // pk | global
  const category = (sp.get("category") ?? "").trim().slice(0, 60);
  const brand = (sp.get("brand") ?? "").trim().slice(0, 80);
  const page = Math.max(0, Math.min(100, Number(sp.get("page") ?? 0) || 0));
  const limit = 24;
  const offset = page * limit;

  if (scope === "global") {
    const where: string[] = [];
    const params: unknown[] = [];
    if (q) {
      params.push(`%${q}%`);
      where.push(`(product_name ILIKE $${params.length} OR brands ILIKE $${params.length})`);
    }
    if (category) {
      params.push(`%${category}%`);
      where.push(`categories ILIKE $${params.length}`);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const items = await query(
      `SELECT id, product_name AS name, brands AS brand, categories AS category,
              price::float AS price, currency, quantity AS size, ingredients_text, countries, image_url, url
       FROM products ${clause}
       ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    const [tot] = await query<{ count: number }>(`SELECT count(*)::int AS count FROM products ${clause}`, params);
    return json({ items, total: tot?.count ?? 0, page, scope: "global", brands: [] });
  }

  const where: string[] = [];
  const params: unknown[] = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(name ILIKE $${params.length} OR brand ILIKE $${params.length} OR ingredients_text ILIKE $${params.length})`);
  }
  if (category) {
    params.push(`%${category}%`);
    where.push(`category ILIKE $${params.length}`);
  }
  if (brand) {
    params.push(brand);
    where.push(`lower(brand) = lower($${params.length})`);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [items, tot, brands] = await Promise.all([
    query(
      `SELECT id, name, brand, category, price_pkr::float AS price_pkr, size, description,
              usage_instructions, ingredients_text, concerns, skin_types, where_to_buy, url, image_url
       FROM pakistani_products ${clause}
       ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    ),
    query<{ count: number }>(`SELECT count(*)::int AS count FROM pakistani_products ${clause}`, params),
    query<{ brand: string; count: number }>(
      `SELECT brand, count(*)::int AS count FROM pakistani_products GROUP BY brand ORDER BY count DESC, brand ASC LIMIT 40`
    ),
  ]);

  return json({ items, total: tot[0]?.count ?? 0, page, scope: "pk", brands });
});

export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, createProductSchema);
  const [item] = await query(
    `INSERT INTO pakistani_products
      (name, brand, category, price_pkr, size, description, usage_instructions, ingredients_text, concerns, skin_types, where_to_buy, url, image_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING id, name, brand, category, price_pkr::float AS price_pkr, size, description, usage_instructions, ingredients_text, concerns, skin_types, where_to_buy, url, image_url`,
    [
      body.name,
      body.brand,
      body.category || "Skincare",
      body.price_pkr ?? null,
      body.size || null,
      body.description || null,
      body.usage_instructions || null,
      body.ingredients_text || null,
      body.concerns || null,
      body.skin_types || null,
      body.where_to_buy || `${body.brand} Official Store`,
      body.url || null,
      body.image_url || null,
    ]
  );
  return json({ ok: true, item }, 201);
});

export const PATCH = handle(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, updateProductSchema);
  const [item] = await query(
    `UPDATE pakistani_products
     SET name = $1, brand = $2, category = $3, price_pkr = $4, size = $5,
         description = $6, usage_instructions = $7, ingredients_text = $8,
         concerns = $9, skin_types = $10, where_to_buy = $11, url = $12, image_url = $13
     WHERE id = $14
     RETURNING id, name, brand, category, price_pkr::float AS price_pkr, size, description, usage_instructions, ingredients_text, concerns, skin_types, where_to_buy, url, image_url`,
    [
      body.name,
      body.brand,
      body.category || "Skincare",
      body.price_pkr ?? null,
      body.size || null,
      body.description || null,
      body.usage_instructions || null,
      body.ingredients_text || null,
      body.concerns || null,
      body.skin_types || null,
      body.where_to_buy || `${body.brand} Official Store`,
      body.url || null,
      body.image_url || null,
      body.id,
    ]
  );
  if (!item) throw new HttpError(404, "Product not found.");
  return json({ ok: true, item });
});

export const DELETE = handle(async (req: Request) => {
  await requireAdmin();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid product id.");
  const rows = await query("DELETE FROM pakistani_products WHERE id = $1 RETURNING id", [id]);
  if (!rows.length) throw new HttpError(404, "Product not found.");
  return json({ ok: true });
});
