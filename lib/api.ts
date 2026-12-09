import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { DbNotConfigured } from "./db";
import { getCurrentUser, type SessionUser } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Please log in to continue.");
  return user;
}

export function isAuthorizedAdmin(user: Pick<SessionUser, "email" | "role" | "status">): boolean {
  if (user.status !== "active") return false;
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (adminEmail) return user.email.toLowerCase() === adminEmail && user.role === "admin";
  return user.role === "admin";
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isAuthorizedAdmin(user)) throw new HttpError(403, "Admin access required.");
  return user;
}

export async function parseBody<T>(req: Request, schema: ZodSchema<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "Invalid request body.");
  }
  return schema.parse(body);
}

/** Wraps a route handler with consistent error handling. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      if (err instanceof ZodError) return json({ error: err.issues[0]?.message ?? "Invalid input." }, 400);
      if (err instanceof DbNotConfigured) return json({ error: "The database isn't connected yet.", code: "NO_DB" }, 503);
      console.error(err);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}

export function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}
