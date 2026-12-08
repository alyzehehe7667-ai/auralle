// Runs every .sql file in /migrations once, in order. Usage: npm run db:migrate
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env first.");
  process.exit(1);
}
const ssl = /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false };
const client = new pg.Client({ connectionString: url, ssl });
await client.connect();
await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);

const dir = path.join(process.cwd(), "migrations");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const { rows } = await client.query("SELECT name FROM schema_migrations");
const done = new Set(rows.map((r) => r.name));

for (const file of files) {
  if (done.has(file)) { console.log(`✓ ${file} (already applied)`); continue; }
  const sql = fs.readFileSync(path.join(dir, file), "utf8");
  try {
    await client.query("BEGIN");
    await client.query(sql);
    await client.query("INSERT INTO schema_migrations(name) VALUES ($1)", [file]);
    await client.query("COMMIT");
    console.log(`✓ ${file} applied`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(`✗ ${file} failed:`, err.message);
    process.exit(1);
  }
}
await client.end();
console.log("Migrations complete.");
