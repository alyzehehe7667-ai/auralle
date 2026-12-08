// Promotes an existing user account to admin. Usage: npm run db:admin -- user@example.com
import "dotenv/config";
import pg from "pg";

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Usage: npm run db:admin -- <user-email>");
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL is not set."); process.exit(1); }

const ssl = /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false };
const client = new pg.Client({ connectionString: url, ssl });
await client.connect();
const res = await client.query("UPDATE users SET role = 'admin' WHERE email = $1 RETURNING id, email, name, role", [email]);
await client.end();
if (!res.rowCount) {
  console.error(`No user found with email: ${email}. Sign up on /signup first, then run this command.`);
  process.exit(1);
}
console.log("Promoted to admin:", res.rows[0]);
