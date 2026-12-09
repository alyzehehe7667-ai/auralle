import { handle, json, requireAdmin } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const RANGES: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90 };

export const GET = handle(async (req: Request) => {
  const admin = await requireAdmin();
  const rangeParam = new URL(req.url).searchParams.get("range") ?? "30d";
  const days = RANGES[rangeParam] ?? 30;
  const effectiveRange = days === 7 ? "7d" : days === 90 ? "90d" : "30d";

  const [counts] = await query<{
    users: number;
    new_users: number;
    active_users: number;
    scans: number;
    photos_total: number;
    photos_shared: number;
    journals: number;
    saved_routines: number;
    saved_total: number;
    products: number;
    pakistani_products: number;
    ingredients: number;
    skin_tones: number;
    chat_requests: number;
    chat_errors: number;
    chat_avg_ms: number | null;
  }>(
    `
    SELECT
      (SELECT count(*)::int FROM users) AS users,
      (SELECT count(*)::int FROM users WHERE created_at >= now() - ($1::int * interval '1 day')) AS new_users,
      (SELECT count(*)::int FROM users WHERE status = 'active') AS active_users,
      (SELECT count(*)::int FROM scan_results) AS scans,
      (SELECT count(*)::int FROM photos) AS photos_total,
      (SELECT count(*)::int FROM photos WHERE admin_consent = true) AS photos_shared,
      (SELECT count(*)::int FROM journal_entries) AS journals,
      (SELECT count(*)::int FROM saved_items WHERE kind = 'routine') AS saved_routines,
      (SELECT count(*)::int FROM saved_items) AS saved_total,
      (SELECT count(*)::int FROM products) AS products,
      (SELECT count(*)::int FROM pakistani_products) AS pakistani_products,
      (SELECT count(*)::int FROM ingredients) AS ingredients,
      (SELECT count(*)::int FROM skin_tones) AS skin_tones,
      (SELECT count(*)::int FROM chat_logs WHERE created_at >= now() - ($1::int * interval '1 day')) AS chat_requests,
      (SELECT count(*)::int FROM chat_logs WHERE status_code >= 400 AND created_at >= now() - ($1::int * interval '1 day')) AS chat_errors,
      (SELECT round(avg(latency_ms))::int FROM chat_logs WHERE created_at >= now() - ($1::int * interval '1 day')) AS chat_avg_ms
    `,
    [days]
  );

  const [userSeries, scanSeries, chatSeries] = await Promise.all([
    query<{ day: string; count: number }>(
      `SELECT to_char(d::date, 'YYYY-MM-DD') AS day, count(u.id)::int AS count
       FROM generate_series((current_date - ($1::int - 1)), current_date, interval '1 day') AS d
       LEFT JOIN users u ON u.created_at::date = d::date
       GROUP BY d ORDER BY d ASC`,
      [days]
    ),
    query<{ day: string; count: number }>(
      `SELECT to_char(d::date, 'YYYY-MM-DD') AS day, count(s.id)::int AS count
       FROM generate_series((current_date - ($1::int - 1)), current_date, interval '1 day') AS d
       LEFT JOIN scan_results s ON s.created_at::date = d::date
       GROUP BY d ORDER BY d ASC`,
      [days]
    ),
    query<{ day: string; count: number; errors: number }>(
      `SELECT to_char(d::date, 'YYYY-MM-DD') AS day,
              count(c.id)::int AS count,
              count(*) FILTER (WHERE c.status_code >= 400)::int AS errors
       FROM generate_series((current_date - ($1::int - 1)), current_date, interval '1 day') AS d
       LEFT JOIN chat_logs c ON c.created_at::date = d::date
       GROUP BY d ORDER BY d ASC`,
      [days]
    ),
  ]);

  const [skinTypes, topConcerns] = await Promise.all([
    query<{ label: string; count: number }>(
      `SELECT coalesce(skin_type, 'unspecified') AS label, count(*)::int AS count
       FROM scan_results
       WHERE created_at >= now() - ($1::int * interval '1 day')
       GROUP BY 1 ORDER BY 2 DESC LIMIT 8`,
      [days]
    ),
    query<{ label: string; count: number }>(
      `SELECT c.val AS label, count(*)::int AS count
       FROM scan_results s,
            LATERAL jsonb_array_elements_text(CASE WHEN jsonb_typeof(s.concerns) = 'array' THEN s.concerns ELSE '[]'::jsonb END) AS c(val)
       WHERE s.created_at >= now() - ($1::int * interval '1 day')
       GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
      [days]
    ),
  ]);

  const [chatTopics, chatErrors] = await Promise.all([
    query<{ topic: string; count: number; avg_ms: number }>(
      `SELECT coalesce(topic_category, 'general') AS topic,
              count(*)::int AS count,
              coalesce(round(avg(latency_ms))::int, 0) AS avg_ms
       FROM chat_logs
       WHERE created_at >= now() - ($1::int * interval '1 day')
       GROUP BY 1 ORDER BY 2 DESC`,
      [days]
    ),
    query<{ error_code: string; status_code: number; count: number }>(
      `SELECT coalesce(error_code, status_code::text) AS error_code, status_code, count(*)::int AS count
       FROM chat_logs
       WHERE status_code >= 400 AND created_at >= now() - ($1::int * interval '1 day')
       GROUP BY 1, 2 ORDER BY 3 DESC`,
      [days]
    ),
  ]);

  const [popularSaved, routineChecksCount, recentActivity] = await Promise.all([
    query<{ kind: string; label: string; source: string | null; count: number }>(
      `SELECT kind, label, max(source) AS source, count(*)::int AS count
       FROM saved_items
       GROUP BY kind, label
       ORDER BY count DESC LIMIT 10`
    ),
    query<{ count: number; am_count: number; pm_count: number }>(
      `SELECT count(*)::int AS count,
              count(*) FILTER (WHERE lower(step_key) LIKE 'am%')::int AS am_count,
              count(*) FILTER (WHERE lower(step_key) LIKE 'pm%')::int AS pm_count
       FROM routine_checks WHERE done = true`
    ),
    query<{ kind: string; title: string; detail: string; created_at: string }>(
      `(SELECT 'user' AS kind, name AS title, 'New user registered' AS detail, created_at FROM users)
       UNION ALL
       (SELECT 'scan' AS kind, coalesce(skin_type, 'Skin scan') AS title, 'Completed AI skin scan' AS detail, created_at FROM scan_results)
       UNION ALL
       (SELECT 'photo' AS kind, kind AS title, 'Shared photo with admin' AS detail, admin_consent_at AS created_at FROM photos WHERE admin_consent = true AND admin_consent_at IS NOT NULL)
       UNION ALL
       (SELECT 'chat' AS kind, coalesce(topic_category, 'general') AS title, 'Ask Auralle request (' || status_code || ')' AS detail, created_at FROM chat_logs)
       ORDER BY created_at DESC LIMIT 18`
    ),
  ]);

  return json({
    range: effectiveRange,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      configuredAdminEmail: (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase() || null,
    },
    counts,
    series: { users: userSeries, scans: scanSeries, chats: chatSeries },
    skinScan: { skinTypes, topConcerns },
    chatbot: { topics: chatTopics, errors: chatErrors },
    engagement: {
      popularSaved,
      routineChecks: routineChecksCount[0] ?? { count: 0, am_count: 0, pm_count: 0 },
      featureUsage: [
        { feature: "Skin Scan", count: counts.scans },
        { feature: "Ask Auralle", count: counts.chat_requests },
        { feature: "Glow Routine Checks", count: routineChecksCount[0]?.count ?? 0 },
        { feature: "Saved Items & Routines", count: counts.saved_total },
        { feature: "Skin Journal", count: counts.journals },
        { feature: "Shared Photos", count: counts.photos_shared },
      ],
    },
    recentActivity,
  });
});
