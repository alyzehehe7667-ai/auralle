import { handle, json, requireUser, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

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

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const user = await requireUser();
  const id = parseId((await ctx.params).id);
  const rows = await query("DELETE FROM photos WHERE id = $1 AND user_id = $2 RETURNING id", [id, user.id]);
  if (!rows.length) throw new HttpError(404, "Photo not found.");
  return json({ ok: true });
});
