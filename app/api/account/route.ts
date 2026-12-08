import { handle, json, requireUser } from "@/lib/api";
import { query } from "@/lib/db";
import { destroySession } from "@/lib/auth";

// Permanently deletes the account. ON DELETE CASCADE removes profile, scans,
// photos, journal, checklist, saved items and sessions.
export const DELETE = handle(async () => {
  const user = await requireUser();
  await destroySession();
  await query("DELETE FROM users WHERE id = $1", [user.id]);
  return json({ ok: true });
});
