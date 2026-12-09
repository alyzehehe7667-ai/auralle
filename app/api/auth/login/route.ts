import { handle, json, parseBody, clientIp, HttpError } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { query } from "@/lib/db";
import { verifyPassword, createSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export const POST = handle(async (req: Request) => {
  const { email, password } = await parseBody(req, loginSchema);
  if (!(await rateLimit(`login:${clientIp(req)}:${email}`, 8, 600))) throw new HttpError(429, "Too many login attempts. Try again in a few minutes.");
  const [user] = await query<{ id: string; name: string; password_hash: string; role: "user" | "admin"; status: "active" | "suspended" }>("SELECT id, name, password_hash, role, status FROM users WHERE email = $1", [email]);
  // Same message for unknown email and wrong password
  if (!user || !(await verifyPassword(password, user.password_hash))) throw new HttpError(401, "Incorrect email or password.");
  if (user.status !== "active") throw new HttpError(403, "Your account is currently suspended. Please contact support.");
  let role = user.role;
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (adminEmail && adminEmail === email && role !== "admin") {
    await query("UPDATE users SET role = 'admin' WHERE id = $1", [user.id]);
    role = "admin";
  }
  await createSession(user.id);
  return json({ ok: true, user: { id: user.id, email, name: user.name, role } });
});
