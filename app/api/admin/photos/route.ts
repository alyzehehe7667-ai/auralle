import { handle, json, requireAdmin } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const userId = (sp.get("userId") ?? "").trim();
  const from = (sp.get("from") ?? "").trim();
  const to = (sp.get("to") ?? "").trim();

  // Enforce strict consent gate: ONLY photos with explicit admin_consent = true are returned.
  const where: string[] = ["p.admin_consent = true"];
  const params: unknown[] = [];

  if (/^[0-9a-f-]{36}$/i.test(userId)) {
    params.push(userId);
    where.push(`p.user_id = $${params.length}`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(from)) {
    params.push(from);
    where.push(`p.taken_on >= $${params.length}::date`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    params.push(to);
    where.push(`p.taken_on <= $${params.length}::date`);
  }

  const photos = await query<{
    id: number; user_id: string; user_name: string; user_email: string;
    kind: string; note: string | null; taken_on: string; admin_consent: boolean; admin_consent_at: string | null; created_at: string;
  }>(
    `SELECT p.id, p.user_id, u.name AS user_name, u.email AS user_email,
            p.kind, p.note, p.taken_on, p.admin_consent, p.admin_consent_at, p.created_at
     FROM photos p
     JOIN users u ON u.id = p.user_id
     WHERE ${where.join(" AND ")}
     ORDER BY p.taken_on DESC, p.created_at DESC
     LIMIT 120`,
    params
  );

  const [summary] = await query<{ total_photos: number; shared_photos: number; private_photos: number }>(
    `SELECT count(*)::int AS total_photos,
            count(*) FILTER (WHERE admin_consent = true)::int AS shared_photos,
            count(*) FILTER (WHERE admin_consent = false)::int AS private_photos
     FROM photos`
  );

  const contributors = await query<{ id: string; name: string; shared_count: number }>(
    `SELECT u.id, u.name, count(p.id)::int AS shared_count
     FROM photos p JOIN users u ON u.id = p.user_id
     WHERE p.admin_consent = true
     GROUP BY u.id, u.name
     ORDER BY u.name ASC`
  );

  return json({ photos, summary, contributors });
});
