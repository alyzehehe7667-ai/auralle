import { handle, json } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const rows = await query<{ section_key: string; data: unknown; updated_at: string }>(
    "SELECT section_key, data, updated_at FROM site_content"
  );
  const content: Record<string, unknown> = {};
  for (const r of rows) content[r.section_key] = r.data;
  return json({ content });
});
