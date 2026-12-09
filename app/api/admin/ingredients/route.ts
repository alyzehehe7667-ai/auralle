import { z } from "zod";
import { handle, json, parseBody, requireAdmin, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const ingredientFields = {
  inci_name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  functions: z.string().trim().max(300).optional(),
  compatibility: z.string().trim().max(600).optional(),
  warnings: z.string().trim().max(600).optional(),
  restriction: z.string().trim().max(400).optional(),
};

const createSchema = z.object(ingredientFields);
const updateSchema = z.object({ id: z.number().int().positive(), ...ingredientFields });

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const page = Math.max(0, Math.min(200, Number(sp.get("page") ?? 0) || 0));
  const limit = 24;
  const offset = page * limit;

  const where: string[] = [];
  const params: unknown[] = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(i.inci_name ILIKE $${params.length} OR i.functions ILIKE $${params.length} OR i.description ILIKE $${params.length})`);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [items, tot] = await Promise.all([
    query<{
      id: number; inci_name: string; description: string | null; functions: string | null;
      compatibility: string | null; warnings: string | null; restriction: string | null;
      connected_pk_count: number;
    }>(
      `SELECT i.id, i.inci_name, i.description, i.functions, i.compatibility, i.warnings, i.restriction,
              (SELECT count(*)::int FROM pakistani_products p WHERE p.ingredients_text ILIKE '%' || i.inci_name || '%') AS connected_pk_count
       FROM ingredients i
       ${clause}
       ORDER BY CASE WHEN i.compatibility IS NOT NULL OR i.warnings IS NOT NULL THEN 0 ELSE 1 END,
                lower(i.inci_name) ASC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    ),
    query<{ count: number }>(`SELECT count(*)::int AS count FROM ingredients i ${clause}`, params),
  ]);

  return json({ items, total: tot[0]?.count ?? 0, page });
});

export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, createSchema);
  const [item] = await query(
    `INSERT INTO ingredients (inci_name, description, functions, compatibility, warnings, restriction, update_date)
     VALUES ($1,$2,$3,$4,$5,$6, to_char(current_date, 'YYYY-MM-DD'))
     RETURNING id, inci_name, description, functions, compatibility, warnings, restriction`,
    [
      body.inci_name,
      body.description || null,
      body.functions || null,
      body.compatibility || null,
      body.warnings || null,
      body.restriction || null,
    ]
  );
  return json({ ok: true, item }, 201);
});

export const PATCH = handle(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, updateSchema);
  const [item] = await query(
    `UPDATE ingredients
     SET inci_name = $1, description = $2, functions = $3, compatibility = $4, warnings = $5, restriction = $6,
         update_date = to_char(current_date, 'YYYY-MM-DD')
     WHERE id = $7
     RETURNING id, inci_name, description, functions, compatibility, warnings, restriction`,
    [
      body.inci_name,
      body.description || null,
      body.functions || null,
      body.compatibility || null,
      body.warnings || null,
      body.restriction || null,
      body.id,
    ]
  );
  if (!item) throw new HttpError(404, "Ingredient not found.");
  return json({ ok: true, item });
});

export const DELETE = handle(async (req: Request) => {
  await requireAdmin();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid ingredient id.");
  const rows = await query("DELETE FROM ingredients WHERE id = $1 RETURNING id", [id]);
  if (!rows.length) throw new HttpError(404, "Ingredient not found.");
  return json({ ok: true });
});
