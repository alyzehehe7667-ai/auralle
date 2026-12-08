import { handle, json, parseBody, requireUser } from "@/lib/api";
import { profileSchema } from "@/lib/validation";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const user = await requireUser();
  await query("INSERT INTO profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING", [user.id]);
  const [profile] = await query("SELECT * FROM profiles WHERE user_id = $1", [user.id]);
  const [{ photos }] = await query<{ photos: number }>("SELECT count(*)::int AS photos FROM photos WHERE user_id = $1", [user.id]);
  return json({ user, profile, photos });
});

export const PUT = handle(async (req: Request) => {
  const user = await requireUser();
  const data = await parseBody(req, profileSchema);
  if (data.name) await query("UPDATE users SET name = $1 WHERE id = $2", [data.name, user.id]);
  const fields = ["skin_type", "skin_concerns", "sensitivity", "hair_type", "hair_concerns", "makeup_style", "makeup_preferences", "budget", "photo_consent"] as const;
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const f of fields) {
    if (data[f] !== undefined) {
      values.push(data[f]);
      sets.push(`${f} = $${values.length}`);
    }
  }
  if (data.photo_consent !== undefined) sets.push(data.photo_consent ? "consent_at = now()" : "consent_at = NULL");
  if (sets.length) {
    values.push(user.id);
    await query(`UPDATE profiles SET ${sets.join(", ")}, updated_at = now() WHERE user_id = $${values.length}`, values);
  }
  // Withdrawing consent deletes every stored photo.
  if (data.photo_consent === false) await query("DELETE FROM photos WHERE user_id = $1", [user.id]);
  const [profile] = await query("SELECT * FROM profiles WHERE user_id = $1", [user.id]);
  return json({ profile });
});
