import { handle, json, parseBody, requireUser, HttpError } from "@/lib/api";
import { journalSchema } from "@/lib/validation";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const user = await requireUser();
  const entries = await query("SELECT id, entry_date, skin_feel, notes, created_at FROM journal_entries WHERE user_id = $1 ORDER BY entry_date DESC, created_at DESC LIMIT 100", [user.id]);
  return json({ entries });
});

export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const e = await parseBody(req, journalSchema);
  const [entry] = await query(
    "INSERT INTO journal_entries (user_id, entry_date, skin_feel, notes) VALUES ($1, COALESCE($2::date, CURRENT_DATE), $3, $4) RETURNING id, entry_date, skin_feel, notes, created_at",
    [user.id, e.entry_date ?? null, e.skin_feel ?? null, e.notes]
  );
  return json({ entry }, 201);
});

export const DELETE = handle(async (req: Request) => {
  const user = await requireUser();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{1,15}$/.test(id)) throw new HttpError(400, "Invalid id.");
  await query("DELETE FROM journal_entries WHERE id = $1 AND user_id = $2", [id, user.id]);
  return json({ ok: true });
});
