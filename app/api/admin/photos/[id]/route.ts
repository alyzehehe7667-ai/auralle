import { handle, HttpError, requireAdmin } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  await requireAdmin();
  const id = (await ctx.params).id;
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid photo id.");
  // Only serve consented photos to admin — private photos never served.
  const [p] = await query<{ mime: string; data: Buffer }>(
    "SELECT mime, data FROM photos WHERE id = $1 AND admin_consent = true",
    [id]
  );
  if (!p) throw new HttpError(404, "Shared photo not found.");
  return new Response(new Uint8Array(p.data), {
    headers: {
      "Content-Type": p.mime,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
