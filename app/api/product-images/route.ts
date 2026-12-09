import { handle, json, requireAdmin, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
const MAX_BYTES = 1_500_000;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const form = await req.formData().catch(() => null);
  if (!form) throw new HttpError(400, "Invalid upload.");
  const file = form.get("image");
  if (!(file instanceof File)) throw new HttpError(400, "No image file attached.");
  if (!TYPES.includes(file.type)) throw new HttpError(400, "Product image must be JPEG, PNG or WebP.");
  if (file.size > MAX_BYTES) throw new HttpError(400, "Product image is too large (max 1.5 MB).");
  const buf = Buffer.from(await file.arrayBuffer());
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  if (!isJpeg && !isPng && !isWebp) throw new HttpError(400, "File is not a valid image.");
  const [row] = await query<{ id: number }>(
    "INSERT INTO product_images (mime, data) VALUES ($1, $2) RETURNING id",
    [file.type, buf]
  );
  return json({ id: row.id, url: `/api/product-images/${row.id}` }, 201);
});
