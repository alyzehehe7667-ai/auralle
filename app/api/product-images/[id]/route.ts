import { handle, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const id = (await ctx.params).id;
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid product image id.");
  const [row] = await query<{ mime: string; data: Buffer }>(
    "SELECT mime, data FROM product_images WHERE id = $1",
    [id]
  );
  if (!row) throw new HttpError(404, "Product image not found.");
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": row.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
