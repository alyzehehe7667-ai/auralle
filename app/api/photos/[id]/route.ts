import { handle, json, parseBody, requireUser, HttpError } from "@/lib/api";
import { query } from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

const consentSchema = z.object({ admin_consent: z.boolean() });

const parseId = (id: string) => {
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid photo id.");
  return id;
};

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = parseId((await ctx.params).id);
  const [p] = await query<{ mime: string; data: Buffer }>("SELECT mime, data FROM photos WHERE id = $1 AND user_id = $2", [id, user.id]);
  if (!p) throw new HttpError(404, "Photo not found.");
  return new Response(new Uint8Array(p.data), {
    headers: { "Content-Type": p.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
});

export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = parseId((await ctx.params).id);
  const { admin_consent } = await parseBody(req, consentSchema);
  const [row] = await query(
    "UPDATE photos SET admin_consent = $1, admin_consent_at = CASE WHEN $1 THEN now() ELSE NULL END WHERE id = $2 AND user_id = $3 RETURNING id, kind, note, taken_on, admin_consent, admin_consent_at, created_at",
    [admin_consent, id, user.id]
  );
  if (!row) throw new HttpError(404, "Photo not found.");
  return json({ photo: row });
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = parseId((await ctx.params).id);
  const rows = await query("DELETE FROM photos WHERE id = $1 AND user_id = $2 RETURNING id", [id, user.id]);
  if (!rows.length) throw new HttpError(404, "Photo not found.");
  return json({ ok: true });
});
