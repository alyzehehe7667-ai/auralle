import { handle, json, requireUser, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
const MAX_BYTES = 1_500_000;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export const GET = handle(async () => {
  const user = await requireUser();
  const photos = await query(
    "SELECT id, kind, note, taken_on, admin_consent, admin_consent_at, created_at FROM photos WHERE user_id = $1 ORDER BY taken_on DESC, created_at DESC",
    [user.id]
  );
  return json({ photos });
});

// Stores a photo only with consent, and only when the user explicitly saves it.
// Photos are private to the user and never used for AI training.
export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const [profile] = await query<{ photo_consent: boolean }>("SELECT photo_consent FROM profiles WHERE user_id = $1", [user.id]);
  if (!profile?.photo_consent) throw new HttpError(403, "Please give photo consent in your Beauty Profile before saving photos.");
  const form = await req.formData().catch(() => null);
  if (!form) throw new HttpError(400, "Invalid upload.");
  const file = form.get("photo");
  const kind = String(form.get("kind") ?? "");
  const note = String(form.get("note") ?? "").slice(0, 200) || null;
  const takenOn = String(form.get("taken_on") ?? "");
  const adminConsent = String(form.get("admin_consent") ?? "") === "true";
  if (!(file instanceof File)) throw new HttpError(400, "No photo attached.");
  if (!TYPES.includes(file.type)) throw new HttpError(400, "Photo must be JPEG, PNG or WebP.");
  if (file.size > MAX_BYTES) throw new HttpError(400, "Photo is too large (max 1.5 MB).");
  if (!["before", "after", "progress"].includes(kind)) throw new HttpError(400, "Invalid photo type.");
  const buf = Buffer.from(await file.arrayBuffer());
  // Verify magic bytes, not just the declared type
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  if (!isJpeg && !isPng && !isWebp) throw new HttpError(400, "File is not a valid image.");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(takenOn) ? takenOn : new Date().toISOString().slice(0, 10);
  const [row] = await query(
    "INSERT INTO photos (user_id, kind, mime, data, note, taken_on, admin_consent, admin_consent_at) VALUES ($1,$2,$3,$4,$5,$6,$7, CASE WHEN $7 THEN now() ELSE NULL END) RETURNING id, kind, note, taken_on, admin_consent, admin_consent_at, created_at",
    [user.id, kind, file.type, buf, note, date, adminConsent]
  );
  return json({ photo: row }, 201);
});

// DELETE /api/photos  -> deletes ALL of the user's photos
export const DELETE = handle(async () => {
  const user = await requireUser();
  const rows = await query("DELETE FROM photos WHERE user_id = $1 RETURNING id", [user.id]);
  return json({ deleted: rows.length });
});
