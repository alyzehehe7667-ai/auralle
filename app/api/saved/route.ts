import { handle, json, parseBody, requireUser, HttpError } from "@/lib/api";
import { savedSchema } from "@/lib/validation";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const user = await requireUser();
  const items = await query("SELECT id, kind, source, ref_id, label, data, created_at FROM saved_items WHERE user_id = $1 ORDER BY created_at DESC", [user.id]);
  return json({ items });
});

export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const s = await parseBody(req, savedSchema);
  if (s.source !== "look" && s.source !== "routine" && !s.ref_id) throw new HttpError(400, "Missing product reference.");
  if (s.ref_id) {
    // Make sure the referenced product really exists (no invented products)
    const table = s.source === "products" ? "products" : "pakistani_products";
    const exists = await query(`SELECT 1 FROM ${table} WHERE id = $1`, [s.ref_id]);
    if (!exists.length) throw new HttpError(404, "Product not found.");
  }
  const [item] = await query(
    `INSERT INTO saved_items (user_id, kind, source, ref_id, label, data) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (user_id, kind, source, ref_id) WHERE ref_id IS NOT NULL DO UPDATE SET label = EXCLUDED.label
     RETURNING id, kind, source, ref_id, label, data, created_at`,
    [user.id, s.kind, s.source, s.ref_id ?? null, s.label, JSON.stringify(s.data)]
  );
  return json({ item }, 201);
});

export const DELETE = handle(async (req: Request) => {
  const user = await requireUser();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid id.");
  await query("DELETE FROM saved_items WHERE id = $1 AND user_id = $2", [id, user.id]);
  return json({ ok: true });
});
