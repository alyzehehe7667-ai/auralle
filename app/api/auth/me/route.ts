import { handle, json } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { dbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";
export const GET = handle(async () => {
  const user = await getCurrentUser();
  return json({ user, db: dbConfigured() });
});
