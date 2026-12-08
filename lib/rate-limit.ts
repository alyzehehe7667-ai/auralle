import "server-only";
import { query, dbConfigured } from "./db";

const memory = new Map<string, number[]>();

/**
 * Sliding-window rate limit. Uses Postgres when available (works across
 * serverless instances on Vercel), otherwise an in-memory fallback.
 * Returns true if the request is allowed.
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  if (dbConfigured()) {
    try {
      const rows = await query<{ n: string }>(
        `SELECT count(*)::text AS n FROM rate_events WHERE key = $1 AND created_at > now() - make_interval(secs => $2)`,
        [key, windowSec]
      );
      if (Number(rows[0]?.n ?? 0) >= limit) return false;
      await query("INSERT INTO rate_events (key) VALUES ($1)", [key]);
      if (Math.random() < 0.05) await query("DELETE FROM rate_events WHERE created_at < now() - interval '1 day'");
      return true;
    } catch {
      // fall through to memory limiter
    }
  }
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => now - t < windowSec * 1000);
  if (hits.length >= limit) {
    memory.set(key, hits);
    return false;
  }
  hits.push(now);
  memory.set(key, hits);
  return true;
}
