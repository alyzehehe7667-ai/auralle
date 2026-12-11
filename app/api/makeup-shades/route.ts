import { handle, json } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export type MakeupShadeRow = {
  id: number;
  brand: string;
  product: string | null;
  shade_name: string;
  category: "lipstick" | "blush" | "foundation" | "eyeshadow";
  hex: string;
  finish: string | null;
  undertone: string | null;
  source: string | null;
};

export const GET = handle(async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const brand = (sp.get("brand") ?? "").trim().slice(0, 80);
  const product = (sp.get("product") ?? "").trim().slice(0, 120);
  const category = (sp.get("category") ?? "").trim().toLowerCase().slice(0, 20);

  let hasTableData = false;
  try {
    const rows = await query<{ ok: boolean }>("SELECT EXISTS (SELECT 1 FROM makeup_shades LIMIT 1) AS ok");
    hasTableData = Boolean(rows[0]?.ok);
  } catch {
    return json({
      hasData: false,
      shades: [],
      columns: ["brand", "product", "shade_name", "category", "hex", "finish", "undertone", "source"],
      importCommand: "npm run db:import -- makeup_shades data/your-shades.csv",
    });
  }

  if (!hasTableData) {
    return json({
      hasData: false,
      shades: [],
      columns: ["brand", "product", "shade_name", "category", "hex", "finish", "undertone", "source"],
      importCommand: "npm run db:import -- makeup_shades data/your-shades.csv",
    });
  }

  const where: string[] = [];
  const params: unknown[] = [];

  if (brand) {
    params.push(`%${brand}%`);
    where.push(`brand ILIKE $${params.length}`);
  }
  if (product) {
    params.push(`%${product}%`);
    where.push(`(product ILIKE $${params.length} OR product IS NULL)`);
  }
  if (["lipstick", "blush", "foundation", "eyeshadow"].includes(category)) {
    params.push(category);
    where.push(`category = $${params.length}`);
  }

  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const shades = await query<MakeupShadeRow>(
    `SELECT id, brand, product, shade_name, category, hex, finish, undertone, source
     FROM makeup_shades
     ${clause}
     ORDER BY brand, product NULLS LAST, shade_name
     LIMIT 80`,
    params
  );

  // If exact product match returned 0 rows, broaden to brand-level shades so user still sees imported shades for that brand
  let finalShades = shades;
  let matchedBy: "product" | "brand" | "all" = product ? "product" : brand ? "brand" : "all";
  if (shades.length === 0 && brand && product) {
    finalShades = await query<MakeupShadeRow>(
      `SELECT id, brand, product, shade_name, category, hex, finish, undertone, source
       FROM makeup_shades
       WHERE brand ILIKE $1
       ORDER BY product NULLS LAST, shade_name
       LIMIT 80`,
      [`%${brand}%`]
    );
    matchedBy = "brand";
  }

  return json({
    hasData: true,
    matchedBy,
    shades: finalShades,
    columns: ["brand", "product", "shade_name", "category", "hex", "finish", "undertone", "source"],
    importCommand: "npm run db:import -- makeup_shades data/your-shades.csv",
  });
});
