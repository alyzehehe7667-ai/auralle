import { z } from "zod";
import { handle, json, parseBody, requireAdmin } from "@/lib/api";
import { query } from "@/lib/db";
import { ACTIVES, CONCERN_CARE, CONFLICTS, FACE_SHAPES, OCCASIONS, SEASONS, TUTORIALS } from "@/lib/beauty-data";

export const dynamic = "force-dynamic";

const DEFAULT_CONTENT = {
  glow_routine: {
    morningSteps: ["Gentle cleanser", "Targeted treatment", "Barrier moisturizer", "Broad-spectrum SPF 30+"],
    eveningSteps: ["Makeup-melt / gentle cleanser", "Active / recovery treatment", "Nourishing moisturizer or soothing balm"],
    actives: ACTIVES,
    conflicts: CONFLICTS,
    concernCare: CONCERN_CARE,
  },
  color_studio: {
    seasons: SEASONS,
    undertoneNotes: {
      warm: "Golden, peachy or olive undertones flatter warm neutrals, terracotta, peach, warm browns and gold hardware.",
      cool: "Pink, rosy or blue undertones pair effortlessly with berry, rosewood, cool taupe and silver hardware.",
      neutral: "Balanced undertones bridge warm and cool shades comfortably across soft rose, caramel and mauve.",
      olive: "Muted green-gold undertones shine in muted berry, terracotta rose, warm fig and brushed champagne tones.",
    },
    faceShapes: FACE_SHAPES,
    occasions: OCCASIONS,
    tutorials: TUTORIALS,
  },
};

const putSchema = z.object({
  section_key: z.enum(["glow_routine", "color_studio"]),
  data: z.record(z.string(), z.unknown()),
});

export const GET = handle(async () => {
  await requireAdmin();
  const rows = await query<{ section_key: string; data: unknown; updated_at: string }>(
    "SELECT section_key, data, updated_at FROM site_content"
  );
  const map: Record<string, unknown> = { ...DEFAULT_CONTENT };
  const updatedAt: Record<string, string | null> = { glow_routine: null, color_studio: null };
  for (const r of rows) {
    map[r.section_key] = r.data;
    updatedAt[r.section_key] = r.updated_at;
  }
  return json({ content: map, defaults: DEFAULT_CONTENT, updatedAt });
});

export const PUT = handle(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, putSchema);
  const [saved] = await query<{ section_key: string; data: unknown; updated_at: string }>(
    `INSERT INTO site_content (section_key, data, updated_at, updated_by)
     VALUES ($1, $2::jsonb, now(), $3)
     ON CONFLICT (section_key) DO UPDATE
       SET data = EXCLUDED.data, updated_at = now(), updated_by = EXCLUDED.updated_by
     RETURNING section_key, data, updated_at`,
    [body.section_key, JSON.stringify(body.data), admin.id]
  );
  return json({ ok: true, saved });
});
