import { handle, json, parseBody, requireUser, HttpError } from "@/lib/api";
import { checklistSchema } from "@/lib/validation";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = handle(async (req: Request) => {
  const user = await requireUser();
  const sp = new URL(req.url).searchParams;
  const date = sp.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Invalid date.");
  const done = await query<{ step_key: string }>("SELECT step_key FROM routine_checks WHERE user_id = $1 AND check_date = $2 AND done", [user.id, date]);
  // last 14 days streak data
  const history = await query<{ check_date: string; n: number }>(
    "SELECT to_char(check_date, 'YYYY-MM-DD') AS check_date, count(*)::int AS n FROM routine_checks WHERE user_id = $1 AND done AND check_date > $2::date - 14 GROUP BY check_date ORDER BY check_date",
    [user.id, date]
  );
  return json({ done: done.map((d) => d.step_key), history });
});

export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const c = await parseBody(req, checklistSchema);
  if (c.done) {
    await query("INSERT INTO routine_checks (user_id, check_date, step_key, done) VALUES ($1,$2,$3,true) ON CONFLICT (user_id, check_date, step_key) DO UPDATE SET done = true", [user.id, c.date, c.step_key]);
  } else {
    await query("DELETE FROM routine_checks WHERE user_id = $1 AND check_date = $2 AND step_key = $3", [user.id, c.date, c.step_key]);
  }
  return json({ ok: true });
});
