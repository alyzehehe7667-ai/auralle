import { z } from "zod";
import { handle, json, parseBody } from "@/lib/api";
import { query, tableHasRows } from "@/lib/db";
import { irritantReason } from "@/lib/beauty-data";

const schema = z.object({ text: z.string().trim().min(2, "Paste an ingredient list.").max(6000) });

/** Splits an INCI list on commas that are not inside parentheses. */
function splitInci(text: string) {
  const out: string[] = [];
  let depth = 0, cur = "";
  for (const ch of text.replace(/^ingredients\s*[:\-]/i, "")) {
    if (ch === "(" || ch === "[") depth++;
    if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    if ((ch === "," || ch === ";" || ch === "\n" || ch === "•") && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out
    .map((s) => s.replace(/\*+/g, "").replace(/\.$/, "").replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 1 && s.length < 160)
    .slice(0, 80);
}

export const POST = handle(async (req: Request) => {
  const { text } = await parseBody(req, schema);
  const names = splitInci(text);
  const hasData = await tableHasRows("ingredients");
  let found = new Map<string, { inci_name: string; functions: string | null; description: string | null; restriction: string | null }>();
  if (hasData) {
    const keys = [...new Set(names.flatMap((n) => [n.toLowerCase(), n.toLowerCase().replace(/\s*\(.*?\)\s*/g, " ").trim()]))];
    const rows = await query<{ inci_name: string; functions: string | null; description: string | null; restriction: string | null }>(
      `SELECT DISTINCT ON (lower(inci_name)) inci_name, functions, description, restriction FROM ingredients WHERE lower(inci_name) = ANY($1)`,
      [keys]
    );
    found = new Map(rows.map((r) => [r.inci_name.toLowerCase(), r]));
  }
  const results = names.map((name) => {
    const k = name.toLowerCase();
    const row = found.get(k) ?? found.get(k.replace(/\s*\(.*?\)\s*/g, " ").trim());
    return {
      name,
      found: Boolean(row),
      inci_name: row?.inci_name ?? null,
      functions: row?.functions ?? null,
      description: row?.description ?? null,
      restriction: row?.restriction ?? null,
      irritant: irritantReason(name),
    };
  });
  return json({ hasData, results });
});
