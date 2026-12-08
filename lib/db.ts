import "server-only";
import { Pool, types, type QueryResultRow } from "pg";

// Return BIGINT / BIGSERIAL ids as JS numbers (they stay far below 2^53)
types.setTypeParser(20, (v) => Number.parseInt(v, 10));
// Return DATE columns as plain YYYY-MM-DD strings (no timezone shifting)
types.setTypeParser(1082, (v) => v);

declare global {
  // eslint-disable-next-line no-var
  var __auralle_pool: Pool | undefined;
}

export function dbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new DbNotConfigured();
  if (!global.__auralle_pool) {
    const local = /sslmode=disable|localhost|127\.0\.0\.1/.test(url);
    global.__auralle_pool = new Pool({
      connectionString: url,
      ssl: local ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 10_000,
    });
  }
  return global.__auralle_pool;
}

export class DbNotConfigured extends Error {
  constructor() {
    super("Database is not configured (DATABASE_URL missing).");
  }
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const res = await getPool().query<T>(text, params);
  return res.rows;
}

/** Returns true if a reference table exists and has at least one row. */
export async function tableHasRows(table: "ingredients" | "products" | "pakistani_products" | "skin_tones") {
  try {
    const rows = await query<{ has: boolean }>(`SELECT EXISTS (SELECT 1 FROM ${table} LIMIT 1) AS has`);
    return rows[0]?.has ?? false;
  } catch {
    return false;
  }
}
