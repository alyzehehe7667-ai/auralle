import { z } from "zod";
import { handle, json, parseBody, HttpError } from "@/lib/api";
import { query, tableHasRows } from "@/lib/db";
import { deltaE } from "@/lib/color";

export const dynamic = "force-dynamic";

const schema = z.object({ L: z.number().min(0).max(100), a: z.number().min(-60).max(60), b: z.number().min(-60).max(80) });

// Browse international foundation shades by brand, undertone and search query
export const GET = handle(async (req: Request) => {
  if (!(await tableHasRows("skin_tones"))) return json({ hasData: false, brands: [], shades: [] });
  const sp = new URL(req.url).searchParams;
  const brand = (sp.get("brand") ?? "").trim().slice(0, 80);
  const undertone = (sp.get("undertone") ?? "").trim().toLowerCase();
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const page = Math.max(0, Math.min(50, Number(sp.get("page") ?? 0) || 0));
  if (undertone && !["warm", "cool", "neutral", "olive"].includes(undertone)) throw new HttpError(400, "Invalid undertone.");

  const where: string[] = ["TRUE"];
  const params: unknown[] = [];
  if (brand) { params.push(brand); where.push(`brand = $${params.length}`); }
  if (undertone) { params.push(undertone); where.push(`undertone = $${params.length}`); }
  if (q) { params.push(`%${q}%`); where.push(`(product ILIKE $${params.length} OR shade_name ILIKE $${params.length} OR brand ILIKE $${params.length})`); }

  params.push(24, page * 24);
  const shades = await query<{ id: number; brand: string | null; product: string | null; shade_name: string | null; hex: string; lightness: number; lab_a: number; lab_b: number; undertone: string | null; image_url: string | null; url: string | null }>(
    `SELECT id, brand, product, shade_name, hex, lightness, lab_a, lab_b, undertone, image_url, url FROM skin_tones
     WHERE ${where.join(" AND ")} ORDER BY (image_url IS NULL), brand, product, shade_name LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const brands = await query<{ brand: string; count: number }>(
    `SELECT brand, count(*)::int AS count FROM skin_tones WHERE brand IS NOT NULL GROUP BY brand ORDER BY count DESC, brand LIMIT 60`
  );
  return json({ hasData: true, brands: brands.map((b) => b.brand), shades });
});

// Nearest foundation shades to the measured skin colour (CIELAB ΔE).
export const POST = handle(async (req: Request) => {
  const target = await parseBody(req, schema);
  if (!(await tableHasRows("skin_tones"))) return json({ hasData: false, matches: [] });
  const rows = await query<{ id: number; brand: string | null; product: string | null; shade_name: string | null; hex: string; lightness: number; lab_a: number; lab_b: number; undertone: string | null; image_url: string | null; url: string | null }>(
    `SELECT id, brand, product, shade_name, hex, lightness, lab_a, lab_b, undertone, image_url, url FROM skin_tones
     WHERE lightness BETWEEN $1 - 10 AND $1 + 10 AND lab_a IS NOT NULL LIMIT 5000`,
    [target.L]
  );
  const matches = rows
    .map((r) => ({ ...r, deltaE: deltaE(target, { L: r.lightness, a: r.lab_a, b: r.lab_b }) }))
    .sort((x, y) => x.deltaE - y.deltaE)
    .slice(0, 12)
    .map((r) => ({ ...r, deltaE: Math.round(r.deltaE * 10) / 10 }));
  return json({ hasData: true, matches });
});
