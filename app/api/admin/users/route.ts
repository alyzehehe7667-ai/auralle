import { z } from "zod";
import { handle, json, parseBody, requireAdmin, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const patchUserSchema = z.object({
  user_id: z.string().uuid(),
  status: z.enum(["active", "suspended"]).optional(),
  role: z.enum(["user", "admin"]).optional(),
});

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const userId = sp.get("id");

  if (userId) {
    if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new HttpError(400, "Invalid user id.");
    const [user] = await query<{
      id: string; name: string; email: string; role: string; status: string; created_at: string;
      skin_type: string | null; skin_concerns: string[] | null; sensitivity: string | null;
      hair_type: string | null; makeup_style: string | null; budget: string | null; photo_consent: boolean | null;
    }>(
      `SELECT u.id, u.name, u.email, u.role, u.status, u.created_at,
              p.skin_type, p.skin_concerns, p.sensitivity, p.hair_type, p.makeup_style, p.budget, p.photo_consent
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = $1`,
      [userId]
    );
    if (!user) throw new HttpError(404, "User not found.");

    const [savedItems, stats] = await Promise.all([
      query<{ id: number; kind: string; source: string | null; label: string; created_at: string }>(
        `SELECT id, kind, source, label, created_at FROM saved_items WHERE user_id = $1 ORDER BY created_at DESC LIMIT 25`,
        [userId]
      ),
      query<{ scans: number; journals: number; routine_checks: number; photos_total: number; photos_shared: number }>(
        `SELECT
          (SELECT count(*)::int FROM scan_results WHERE user_id = $1) AS scans,
          (SELECT count(*)::int FROM journal_entries WHERE user_id = $1) AS journals,
          (SELECT count(*)::int FROM routine_checks WHERE user_id = $1) AS routine_checks,
          (SELECT count(*)::int FROM photos WHERE user_id = $1) AS photos_total,
          (SELECT count(*)::int FROM photos WHERE user_id = $1 AND admin_consent = true) AS photos_shared`,
        [userId]
      ),
    ]);
    return json({ user, savedItems, stats: stats[0] });
  }

  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const status = sp.get("status") ?? "all";
  const from = sp.get("from") ?? "";
  const to = sp.get("to") ?? "";

  const where: string[] = [];
  const params: unknown[] = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }
  if (status === "active" || status === "suspended") {
    params.push(status);
    where.push(`u.status = $${params.length}`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(from)) {
    params.push(from);
    where.push(`u.created_at::date >= $${params.length}::date`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    params.push(to);
    where.push(`u.created_at::date <= $${params.length}::date`);
  }

  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const users = await query<{
    id: string; name: string; email: string; role: string; status: string; created_at: string;
    skin_type: string | null; scans_count: number; routines_count: number; shared_photos_count: number;
  }>(
    `SELECT u.id, u.name, u.email, u.role, u.status, u.created_at, p.skin_type,
            (SELECT count(*)::int FROM scan_results s WHERE s.user_id = u.id) AS scans_count,
            (SELECT count(*)::int FROM saved_items sv WHERE sv.user_id = u.id AND sv.kind = 'routine') AS routines_count,
            (SELECT count(*)::int FROM photos ph WHERE ph.user_id = u.id AND ph.admin_consent = true) AS shared_photos_count
     FROM users u
     LEFT JOIN profiles p ON p.user_id = u.id
     ${clause}
     ORDER BY u.created_at DESC LIMIT 100`,
    params
  );

  return json({ users });
});

export const PATCH = handle(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, patchUserSchema);
  if (!body.status && !body.role) throw new HttpError(400, "No update fields provided.");

  if (body.user_id === admin.id) {
    if (body.status === "suspended") throw new HttpError(400, "You cannot suspend your own admin account.");
    if (body.role === "user") throw new HttpError(400, "You cannot remove your own admin privileges.");
  }

  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (body.role === "admin" && adminEmail) {
    const [target] = await query<{ email: string }>("SELECT email FROM users WHERE id = $1", [body.user_id]);
    if (!target) throw new HttpError(404, "User not found.");
    if (target.email.toLowerCase() !== adminEmail) {
      throw new HttpError(403, `Admin access is locked to ADMIN_EMAIL (${adminEmail}).`);
    }
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  if (body.status) {
    params.push(body.status);
    sets.push(`status = $${params.length}`);
  }
  if (body.role) {
    params.push(body.role);
    sets.push(`role = $${params.length}`);
  }
  params.push(body.user_id);

  const [updated] = await query<{ id: string; name: string; email: string; role: string; status: string }>(
    `UPDATE users SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING id, name, email, role, status`,
    params
  );
  if (!updated) throw new HttpError(404, "User not found.");

  if (body.status === "suspended") {
    await query("DELETE FROM sessions WHERE user_id = $1", [body.user_id]);
  }

  return json({ ok: true, user: updated });
});
