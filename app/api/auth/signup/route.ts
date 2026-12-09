import { handle, json, parseBody, clientIp, HttpError } from "@/lib/api";
import { signupSchema } from "@/lib/validation";
import { query } from "@/lib/db";
import { hashPassword, createSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export const POST = handle(async (req: Request) => {
  if (!(await rateLimit(`signup:${clientIp(req)}`, 5, 600))) throw new HttpError(429, "Too many sign-up attempts. Try again in a few minutes.");
  const { name, email, password } = await parseBody(req, signupSchema);
  const existing = await query("SELECT 1 FROM users WHERE email = $1", [email]);
  if (existing.length) throw new HttpError(409, "An account with this email already exists.");
  const hash = await hashPassword(password);
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const role = adminEmail && adminEmail === email ? "admin" : "user";
  const [user] = await query<{ id: string }>("INSERT INTO users (email, password_hash, name, role, status) VALUES ($1, $2, $3, $4, 'active') RETURNING id", [email, hash, name, role]);
  await query("INSERT INTO profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING", [user.id]);
  await createSession(user.id);
  return json({ ok: true, user: { id: user.id, email, name, role, status: "active", isAdmin: role === "admin" } }, 201);
});
