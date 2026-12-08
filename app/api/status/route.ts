import { handle, json } from "@/lib/api";
import { dbConfigured, tableHasRows } from "@/lib/db";

export const dynamic = "force-dynamic";
// Tells the UI which datasets are loaded so it can show honest empty states.
export const GET = handle(async () => {
  if (!dbConfigured()) return json({ db: false, ingredients: false, products: false, pakistani_products: false, skin_tones: false, chat: Boolean(process.env.NVIDIA_API_KEY) });
  const [ingredients, products, pakistani_products, skin_tones] = await Promise.all([
    tableHasRows("ingredients"), tableHasRows("products"), tableHasRows("pakistani_products"), tableHasRows("skin_tones"),
  ]);
  return json({ db: true, ingredients, products, pakistani_products, skin_tones, chat: Boolean(process.env.NVIDIA_API_KEY) });
});
