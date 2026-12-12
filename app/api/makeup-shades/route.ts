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

  const columns = ["brand", "product", "shade_name", "category", "hex", "finish", "undertone", "source"];
  const importCommand = "npm run db:import -- makeup_shades data/your-shades.csv";

  const isFoundationProduct = /foundation|skin tint|tinted moisturizer|concealer|powder|flawless filter/i.test(product);

  let shades: MakeupShadeRow[] = [];
  let matchedBy: "product" | "brand" | "skin_tones" | "all" = product ? "product" : brand ? "brand" : "all";

  // 1. Try exact product + brand match in makeup_shades first (e.g., Dior Backstage Rosy Glow Powder Blush)
  try {
    const where: string[] = [];
    const params: unknown[] = [];
    if (brand) {
      params.push(`%${brand}%`);
      where.push(`brand ILIKE $${params.length}`);
    }
    if (product) {
      // Match either full product name or core product phrase (before "—" or "SPF")
      const coreProduct = product.split("—")[0].replace(/\s*SPF\s*\d+\+?/i, "").trim();
      params.push(`%${coreProduct}%`);
      where.push(`(product ILIKE $${params.length} OR $${params.length} ILIKE '%' || product || '%')`);
    }
    if (["lipstick", "blush", "foundation", "eyeshadow"].includes(category)) {
      params.push(category);
      where.push(`category = $${params.length}`);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    shades = await query<MakeupShadeRow>(
      `SELECT id, brand, product, shade_name, category, hex, finish, undertone, source
       FROM makeup_shades
       ${clause}
       ORDER BY brand, product NULLS LAST, shade_name
       LIMIT 48`,
      params
    );
  } catch {
    shades = [];
  }

  // 2. If foundation/complexion product had no rows in makeup_shades, pull real imported shades from skin_tones (allShades.csv)
  if (shades.length === 0 && brand && (isFoundationProduct || category === "foundation")) {
    try {
      const coreProduct = product.split("—")[0].replace(/\s*SPF\s*\d+\+?/i, "").trim();
      const brandPrefix = brand.split(" ")[0];
      let stRows = coreProduct
        ? await query<{ id: number; brand: string; product: string | null; shade_name: string | null; hex: string; undertone: string | null; source: string | null }>(
            `SELECT id, brand, product, shade_name, hex, undertone, source
             FROM skin_tones
             WHERE brand ILIKE $1 AND product ILIKE $2
             ORDER BY lightness DESC NULLS LAST
             LIMIT 24`,
            [`%${brandPrefix}%`, `%${coreProduct.split(" ").slice(0, 3).join("%")}%`]
          )
        : [];

      if (stRows.length === 0) {
        stRows = await query<{ id: number; brand: string; product: string | null; shade_name: string | null; hex: string; undertone: string | null; source: string | null }>(
          `SELECT id, brand, product, shade_name, hex, undertone, source
           FROM skin_tones
           WHERE brand ILIKE $1
           ORDER BY lightness DESC NULLS LAST
           LIMIT 24`,
          [`%${brandPrefix}%`]
        );
      }

      if (stRows.length > 0) {
        shades = stRows.map((r) => ({
          id: 1_000_000 + Number(r.id),
          brand: r.brand,
          product: r.product,
          shade_name: r.shade_name ?? r.hex,
          category: "foundation",
          hex: r.hex,
          finish: /matte/i.test(r.product ?? "") ? "matte" : /glow|luminous|radiant|dewy/i.test(r.product ?? "") ? "dewy" : "natural",
          undertone: r.undertone,
          source: r.source ?? "skin_tones",
        }));
        matchedBy = "skin_tones";
      }
    } catch {
      // ignore fallback errors
    }
  }

  // 3. Broaden to brand-level shades in makeup_shades if exact product had 0 rows
  if (shades.length === 0 && brand && product) {
    try {
      shades = await query<MakeupShadeRow>(
        `SELECT id, brand, product, shade_name, category, hex, finish, undertone, source
         FROM makeup_shades
         WHERE brand ILIKE $1
         ORDER BY product NULLS LAST, shade_name
         LIMIT 48`,
        [`%${brand}%`]
      );
      matchedBy = "brand";
    } catch {
      shades = [];
    }
  }

  // 4. Final fallback to brand-level imported foundation shades in skin_tones
  if (shades.length === 0 && brand) {
    try {
      const brandPrefix = brand.split(" ")[0];
      const stRows = await query<{ id: number; brand: string; product: string | null; shade_name: string | null; hex: string; undertone: string | null; source: string | null }>(
        `SELECT id, brand, product, shade_name, hex, undertone, source
         FROM skin_tones
         WHERE brand ILIKE $1
         ORDER BY lightness DESC NULLS LAST
         LIMIT 24`,
        [`%${brandPrefix}%`]
      );
      if (stRows.length > 0) {
        shades = stRows.map((r) => ({
          id: 1_000_000 + Number(r.id),
          brand: r.brand,
          product: r.product,
          shade_name: r.shade_name ?? r.hex,
          category: "foundation",
          hex: r.hex,
          finish: /matte/i.test(r.product ?? "") ? "matte" : /glow|luminous|radiant|dewy/i.test(r.product ?? "") ? "dewy" : "natural",
          undertone: r.undertone,
          source: r.source ?? "skin_tones",
        }));
        matchedBy = "skin_tones";
      }
    } catch {
      shades = [];
    }
  }

  return json({
    hasData: shades.length > 0,
    matchedBy,
    shades,
    columns,
    importCommand,
  });
});
