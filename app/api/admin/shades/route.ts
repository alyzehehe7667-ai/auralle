import { z } from "zod";
import { handle, json, parseBody, requireAdmin, HttpError } from "@/lib/api";
import { query } from "@/lib/db";
import { hexToLab } from "@/lib/color";

export const dynamic = "force-dynamic";

const shadeFields = {
  brand: z.string().trim().min(1).max(80),
  product: z.string().trim().min(1).max(160),
  shade_name: z.string().trim().min(1).max(100),
  hex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Hex must be like #D9A78C"),
  undertone: z.enum(["warm", "cool", "neutral", "olive"]),
  source: z.string().trim().max(80).optional(),
  url: z.string().trim().url().max(300).optional().or(z.literal("")),
  image_url: z.string().trim().max(400).optional().or(z.literal("")),
};

const createSchema = z.object(shadeFields);
const updateSchema = z.object({ id: z.number().int().positive(), ...shadeFields });

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const undertone = (sp.get("undertone") ?? "").trim().toLowerCase();
  const page = Math.max(0, Math.min(200, Number(sp.get("page") ?? 0) || 0));
  const limit = 24;
  const offset = page * limit;

  const where: string[] = [];
  const params: unknown[] = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(brand ILIKE $${params.length} OR product ILIKE $${params.length} OR shade_name ILIKE $${params.length})`);
  }
  if (["warm", "cool", "neutral", "olive"].includes(undertone)) {
    params.push(undertone);
    where.push(`lower(undertone) = $${params.length}`);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [items, tot] = await Promise.all([
    query(
      `SELECT id, brand, product, shade_name, hex, undertone, source, url, image_url, round(lightness::numeric, 1)::float AS lightness
       FROM skin_tones ${clause}
       ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    ),
    query<{ count: number }>(`SELECT count(*)::int AS count FROM skin_tones ${clause}`, params),
  ]);

  return json({ items, total: tot[0]?.count ?? 0, page });
});

export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, createSchema);
  const lab = hexToLab(body.hex);
  const [item] = await query(
    `INSERT INTO skin_tones (brand, product, shade_name, hex, lightness, lab_a, lab_b, undertone, source, url, image_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING id, brand, product, shade_name, hex, undertone, source, url, image_url`,
    [
      body.brand,
      body.product,
      body.shade_name,
      body.hex.toUpperCase(),
      lab?.L ?? null,
      lab?.a ?? null,
      lab?.b ?? null,
      body.undertone,
      body.source || "admin",
      body.url || null,
      body.image_url || null,
    ]
  );
  return json({ ok: true, item }, 201);
});

export const PATCH = handle(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, updateSchema);
  const lab = hexToLab(body.hex);
  const [item] = await query(
    `UPDATE skin_tones
     SET brand = $1, product = $2, shade_name = $3, hex = $4, lightness = $5, lab_a = $6, lab_b = $7, undertone = $8, source = $9, url = $10, image_url = $11
     WHERE id = $12
     RETURNING id, brand, product, shade_name, hex, undertone, source, url, image_url`,
    [
      body.brand,
      body.product,
      body.shade_name,
      body.hex.toUpperCase(),
      lab?.L ?? null,
      lab?.a ?? null,
      lab?.b ?? null,
      body.undertone,
      body.source || "admin",
      body.url || null,
      body.image_url || null,
      body.id,
    ]
  );
  if (!item) throw new HttpError(404, "Shade not found.");
  return json({ ok: true, item });
});

export const DELETE = handle(async (req: Request) => {
  await requireAdmin();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid shade id.");
  const rows = await query("DELETE FROM skin_tones WHERE id = $1 RETURNING id", [id]);
  if (!rows.length) throw new HttpError(404, "Shade not found.");
  return json({ ok: true });
});
