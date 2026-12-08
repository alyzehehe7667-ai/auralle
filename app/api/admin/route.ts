import { z } from "zod";
import { handle, json, parseBody, requireAdmin, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const pkProductSchema = z.object({
  action: z.literal("add_pk_product"),
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().min(2).max(80),
  category: z.string().trim().max(60).optional(),
  price_pkr: z.number().positive().max(200000).nullable().optional(),
  size: z.string().trim().max(40).optional(),
  ingredients_text: z.string().trim().max(2000).optional(),
  concerns: z.string().trim().max(200).optional(),
  skin_types: z.string().trim().max(120).optional(),
  where_to_buy: z.string().trim().max(120).optional(),
  url: z.string().trim().url().max(300).optional().or(z.literal("")),
  image_url: z.string().trim().url().max(400).optional().or(z.literal("")),
});

const roleSchema = z.object({
  action: z.literal("set_role"),
  user_id: z.string().uuid(),
  role: z.enum(["user", "admin"]),
});

const postSchema = z.discriminatedUnion("action", [pkProductSchema, roleSchema]);

export const GET = handle(async () => {
  await requireAdmin();
  const [counts] = await query<{
    users: number; scans: number; photos: number; journals: number; saved: number;
    products: number; pakistani_products: number; ingredients: number; skin_tones: number;
  }>(`
    SELECT
      (SELECT count(*)::int FROM users) AS users,
      (SELECT count(*)::int FROM scan_results) AS scans,
      (SELECT count(*)::int FROM photos) AS photos,
      (SELECT count(*)::int FROM journal_entries) AS journals,
      (SELECT count(*)::int FROM saved_items) AS saved,
      (SELECT count(*)::int FROM products) AS products,
      (SELECT count(*)::int FROM pakistani_products) AS pakistani_products,
      (SELECT count(*)::int FROM ingredients) AS ingredients,
      (SELECT count(*)::int FROM skin_tones) AS skin_tones
  `);
  const users = await query<{ id: string; name: string; email: string; role: string; created_at: string }>(
    `SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 50`
  );
  const pkProducts = await query<{ id: number; name: string; brand: string; category: string | null; price_pkr: number | null; size: string | null }>(
    `SELECT id, name, brand, category, price_pkr::float AS price_pkr, size FROM pakistani_products ORDER BY id DESC LIMIT 30`
  );
  return json({ counts, users, pkProducts });
});

export const POST = handle(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, postSchema);

  if (body.action === "set_role") {
    if (body.user_id === admin.id && body.role !== "admin") {
      throw new HttpError(400, "You cannot remove your own admin access.");
    }
    const [updated] = await query<{ id: string; role: string }>(
      `UPDATE users SET role = $1 WHERE id = $2 RETURNING id, role`,
      [body.role, body.user_id]
    );
    if (!updated) throw new HttpError(404, "User not found.");
    return json({ ok: true, user: updated });
  }

  const [item] = await query(
    `INSERT INTO pakistani_products (name, brand, category, price_pkr, size, ingredients_text, concerns, skin_types, where_to_buy, url, image_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING id, name, brand, category, price_pkr::float AS price_pkr, size`,
    [
      body.name,
      body.brand,
      body.category || "Skincare",
      body.price_pkr ?? null,
      body.size || null,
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

export const DELETE = handle(async (req: Request) => {
  await requireAdmin();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid id.");
  const rows = await query("DELETE FROM pakistani_products WHERE id = $1 RETURNING id", [id]);
  if (!rows.length) throw new HttpError(404, "Product not found.");
  return json({ ok: true });
});
