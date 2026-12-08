import { handle, json, parseBody, requireUser } from "@/lib/api";
import { scanSchema } from "@/lib/validation";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const user = await requireUser();
  const scans = await query(
    `SELECT id, created_at, skin_type, oiliness, dryness, redness, unevenness, tone_hex, lab_l, lab_a, lab_b, ita, undertone, face_shape, concerns
     FROM scan_results WHERE user_id = $1 ORDER BY created_at DESC LIMIT 60`,
    [user.id]
  );
  return json({ scans });
});

// Saves numeric results only — never the photo.
export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const s = await parseBody(req, scanSchema);
  const [row] = await query(
    `INSERT INTO scan_results (user_id, skin_type, oiliness, dryness, redness, unevenness, tone_hex, lab_l, lab_a, lab_b, ita, undertone, face_shape, concerns, questionnaire, quality)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id, created_at`,
    [user.id, s.skin_type, s.oiliness, s.dryness, s.redness, s.unevenness, s.tone_hex, s.lab_l, s.lab_a, s.lab_b, s.ita, s.undertone, s.face_shape,
     JSON.stringify(s.concerns), JSON.stringify(s.questionnaire), JSON.stringify(s.quality)]
  );
  // Keep the profile's skin type in sync with the latest estimate
  await query("UPDATE profiles SET skin_type = $1, updated_at = now() WHERE user_id = $2", [s.skin_type, user.id]);
  return json({ scan: row }, 201);
});
