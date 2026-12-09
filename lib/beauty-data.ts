// Editorial knowledge used across Auralle. These are colour-theory palettes,
// routine rules and guides — NOT product data. Products and ingredients
// always come from the database (CosIng, Open Beauty Facts, manual PK list).

import type { Undertone } from "./color";

export type Season = "Spring" | "Summer" | "Autumn" | "Winter";
export type Swatch = { name: string; hex: string };

export const SEASONS: Record<
  Season,
  {
    tagline: string;
    description: string;
    palette: Swatch[];
    clothing: { best: Swatch[]; avoid: Swatch[] };
    lipstick: Swatch[];
    blush: Swatch[];
    eyeshadow: Swatch[];
    metals: string;
  }
> = {
  Spring: {
    tagline: "Warm · Light · Clear",
    description: "Your colouring has golden warmth and a fresh lightness. Clear, sunny, warm colours make your skin look lit from within.",
    palette: [
      { name: "Peach", hex: "#F7B289" }, { name: "Warm coral", hex: "#F27A63" }, { name: "Golden yellow", hex: "#F4C95D" },
      { name: "Light camel", hex: "#D6AE7B" }, { name: "Aqua", hex: "#5FC4B8" }, { name: "Warm ivory", hex: "#FBF0DC" },
      { name: "Leaf green", hex: "#8DBF5A" }, { name: "Periwinkle", hex: "#8C9BDD" },
    ],
    clothing: {
      best: [{ name: "Coral", hex: "#F27A63" }, { name: "Ivory", hex: "#FBF0DC" }, { name: "Turquoise", hex: "#3FB5A8" }, { name: "Camel", hex: "#C9A06B" }, { name: "Apple green", hex: "#8DBF5A" }],
      avoid: [{ name: "Black", hex: "#1C1C1C" }, { name: "Icy grey", hex: "#C9CED6" }, { name: "Burgundy", hex: "#6E1F2E" }],
    },
    lipstick: [{ name: "Coral pink", hex: "#E9725F" }, { name: "Peach nude", hex: "#D98E73" }, { name: "Warm red", hex: "#D23B2E" }, { name: "Apricot", hex: "#E8956B" }],
    blush: [{ name: "Peach", hex: "#F4A582" }, { name: "Warm coral", hex: "#EE8B74" }, { name: "Apricot", hex: "#F1A77E" }],
    eyeshadow: [{ name: "Champagne", hex: "#EED9B6" }, { name: "Golden bronze", hex: "#B9874A" }, { name: "Soft teal", hex: "#4E9A93" }, { name: "Warm taupe", hex: "#A58A6E" }],
    metals: "Yellow gold, rose gold",
  },
  Summer: {
    tagline: "Cool · Light · Soft",
    description: "Your colouring is cool and gentle with soft contrast. Muted, rosy and dusty shades harmonise beautifully.",
    palette: [
      { name: "Dusty rose", hex: "#D8A1A8" }, { name: "Powder blue", hex: "#A9C3DE" }, { name: "Lavender", hex: "#BBA8D1" },
      { name: "Soft mauve", hex: "#B58BA0" }, { name: "Seafoam", hex: "#A6D3C6" }, { name: "Rose beige", hex: "#E3C9C1" },
      { name: "Slate blue", hex: "#6E829E" }, { name: "Raspberry", hex: "#B3446C" },
    ],
    clothing: {
      best: [{ name: "Soft navy", hex: "#3F4E6B" }, { name: "Powder blue", hex: "#A9C3DE" }, { name: "Rose", hex: "#D8A1A8" }, { name: "Grey-blue", hex: "#8A9BB0" }, { name: "Soft white", hex: "#F3F1EE" }],
      avoid: [{ name: "Orange", hex: "#F07B1F" }, { name: "Mustard", hex: "#C9A227" }, { name: "Rust", hex: "#A6461F" }],
    },
    lipstick: [{ name: "Rosy pink", hex: "#C4687B" }, { name: "Mauve", hex: "#A86B7C" }, { name: "Berry", hex: "#9C3F5F" }, { name: "Soft raspberry", hex: "#B84D6E" }],
    blush: [{ name: "Cool pink", hex: "#E5A3B4" }, { name: "Dusty rose", hex: "#D58D9C" }, { name: "Soft berry", hex: "#C77A90" }],
    eyeshadow: [{ name: "Taupe", hex: "#9C8A86" }, { name: "Soft plum", hex: "#80627A" }, { name: "Slate", hex: "#6E7889" }, { name: "Pearl pink", hex: "#E8D2D6" }],
    metals: "Silver, white gold, platinum",
  },
  Autumn: {
    tagline: "Warm · Deep · Rich",
    description: "Your colouring is warm and earthy with depth. Rich, spiced, golden colours bring out a natural radiance.",
    palette: [
      { name: "Terracotta", hex: "#C0623F" }, { name: "Olive", hex: "#7C7A3A" }, { name: "Mustard", hex: "#C9A227" },
      { name: "Rust", hex: "#A6461F" }, { name: "Teal", hex: "#2F6F6B" }, { name: "Warm brown", hex: "#7A4E2D" },
      { name: "Cream", hex: "#F1E4C8" }, { name: "Forest green", hex: "#3E5B3A" },
    ],
    clothing: {
      best: [{ name: "Olive", hex: "#7C7A3A" }, { name: "Camel", hex: "#B88A55" }, { name: "Rust", hex: "#A6461F" }, { name: "Chocolate", hex: "#5A3A26" }, { name: "Cream", hex: "#F1E4C8" }],
      avoid: [{ name: "Icy pink", hex: "#F4D6E4" }, { name: "Pure black", hex: "#111111" }, { name: "Electric blue", hex: "#1F4BFF" }],
    },
    lipstick: [{ name: "Brick red", hex: "#9E3B2C" }, { name: "Terracotta", hex: "#B5583F" }, { name: "Warm nude", hex: "#A86B52" }, { name: "Cinnamon", hex: "#8C4A35" }],
    blush: [{ name: "Terracotta", hex: "#C2715A" }, { name: "Bronze peach", hex: "#C98663" }, { name: "Brick", hex: "#A85A47" }],
    eyeshadow: [{ name: "Copper", hex: "#B06A3B" }, { name: "Olive khaki", hex: "#7D7648" }, { name: "Deep brown", hex: "#5A3A26" }, { name: "Bronze", hex: "#8C6A3C" }],
    metals: "Antique gold, bronze, copper",
  },
  Winter: {
    tagline: "Cool · Deep · Clear",
    description: "Your colouring is cool with striking contrast. Crisp, saturated and icy colours make your features sharp and luminous.",
    palette: [
      { name: "True red", hex: "#C3122F" }, { name: "Emerald", hex: "#0F7A5A" }, { name: "Royal blue", hex: "#2446A6" },
      { name: "Fuchsia", hex: "#C2185B" }, { name: "Icy pink", hex: "#F4D6E4" }, { name: "Pure white", hex: "#FFFFFF" },
      { name: "Black", hex: "#141414" }, { name: "Deep plum", hex: "#5B1E46" },
    ],
    clothing: {
      best: [{ name: "Black", hex: "#141414" }, { name: "White", hex: "#FFFFFF" }, { name: "Sapphire", hex: "#1F3F99" }, { name: "Emerald", hex: "#0F7A5A" }, { name: "Magenta", hex: "#B3176A" }],
      avoid: [{ name: "Beige", hex: "#D9C3A5" }, { name: "Orange", hex: "#F07B1F" }, { name: "Muted olive", hex: "#8B8657" }],
    },
    lipstick: [{ name: "Blue red", hex: "#B0102C" }, { name: "Fuchsia", hex: "#BF1E62" }, { name: "Deep berry", hex: "#7A1840" }, { name: "Cool plum", hex: "#6B2347" }],
    blush: [{ name: "Cool rose", hex: "#D46A8A" }, { name: "Berry", hex: "#B64A70" }, { name: "Fuchsia tint", hex: "#D45591" }],
    eyeshadow: [{ name: "Charcoal", hex: "#3B3B42" }, { name: "Icy silver", hex: "#D3D6DC" }, { name: "Navy", hex: "#22305A" }, { name: "Plum", hex: "#5B1E46" }],
    metals: "Silver, platinum, white gold",
  },
};

export type Contrast = "low" | "medium" | "high";

/** Seasonal analysis from undertone + depth (L*) + hair/eye contrast. */
export function seasonFor(undertone: Undertone, lightness: number, contrast: Contrast): Season {
  const warm = undertone === "warm" || undertone === "olive";
  const cool = undertone === "cool";
  const light = lightness >= 60;
  if (warm) return light && contrast !== "high" ? "Spring" : "Autumn";
  if (cool) return light && contrast !== "high" ? "Summer" : "Winter";
  // neutral: let contrast decide
  if (contrast === "high") return light ? "Winter" : "Autumn";
  if (contrast === "low") return light ? "Summer" : "Autumn";
  return light ? "Spring" : "Autumn";
}

// ---------- Face shapes ----------
export type FaceShape = "Oval" | "Round" | "Square" | "Heart" | "Oblong" | "Diamond";

export const FACE_SHAPES: Record<FaceShape, { summary: string; contour: string; blush: string; brows: string; lips: string }> = {
  Oval: {
    summary: "Balanced proportions — most techniques suit you, so focus on enhancing rather than reshaping.",
    contour: "Light contour just under the cheekbones; skip heavy sculpting.",
    blush: "Apples of the cheeks, blended softly up toward the temples.",
    brows: "A soft natural arch keeps the balance.",
    lips: "Any lip shape works; play with bold colour.",
  },
  Round: {
    summary: "Face width and length are similar with soft, curved lines. Add gentle definition and vertical lift.",
    contour: "Contour along the sides of the forehead and under the cheekbones in a diagonal toward the mouth corners.",
    blush: "Sweep blush diagonally from the cheekbones up toward the temples — avoid round circles.",
    brows: "A higher, defined arch adds length.",
    lips: "Slightly defined cupid's bow adds structure.",
  },
  Square: {
    summary: "Strong jawline and broad forehead. Soften the angles.",
    contour: "Contour the corners of the jaw and the temples; blend well to round edges.",
    blush: "Rounded application on the apples, blended outward.",
    brows: "Soft, rounded arches rather than sharp angles.",
    lips: "Rounded lip shape and glossy finishes soften the jaw.",
  },
  Heart: {
    summary: "Wider forehead with a narrower chin. Balance the upper and lower face.",
    contour: "Contour the temples and sides of the forehead; a touch on the tip of the chin.",
    blush: "Just below the cheekbones, blended horizontally toward the ears.",
    brows: "Soft, low arches; avoid very high or angular brows.",
    lips: "Draw attention down with a fuller, brighter lip.",
  },
  Oblong: {
    summary: "Face is noticeably longer than wide. Create the illusion of width.",
    contour: "Contour along the hairline and under the chin to shorten length.",
    blush: "Horizontal application across the apples toward the ears.",
    brows: "Straighter, flatter brows add width.",
    lips: "Extend colour slightly at the outer corners.",
  },
  Diamond: {
    summary: "Cheekbones are the widest point with a narrow forehead and chin.",
    contour: "Contour the outer cheekbones softly; highlight the centre of the forehead and chin.",
    blush: "Slightly below the cheekbones, blended upward.",
    brows: "Curved brows soften the cheekbone width.",
    lips: "Medium-full lips with soft definition.",
  },
};

// ---------- Occasion guides ----------
export const OCCASIONS = {
  everyday: {
    title: "Everyday",
    vibe: "Fresh, skin-first and quick (5–10 minutes).",
    steps: [
      "Moisturiser and sunscreen (SPF 30+), let it set for 2 minutes.",
      "Skin tint or a light layer of foundation only where needed; spot-conceal.",
      "Groom brows with a clear or tinted gel.",
      "One coat of mascara.",
      "Cream blush tapped onto the cheeks and a touch on the lips.",
      "Tinted balm or a sheer lipstick from your palette.",
    ],
  },
  party: {
    title: "Party",
    vibe: "More definition and glow that lasts through the night.",
    steps: [
      "Prime: mattifying in the T-zone, hydrating on dry areas.",
      "Medium-coverage, long-wear foundation; set the T-zone with powder.",
      "Define the eyes: shimmer on the lid, deeper shade in the crease, liner.",
      "Two coats of mascara or lashes.",
      "Blush + highlighter on the high points of the cheekbones.",
      "Bold lip from your palette; blot and reapply for longevity.",
      "Setting spray to lock everything in.",
    ],
  },
  wedding: {
    title: "Wedding",
    vibe: "Photo-ready, long-lasting and glamorous — plan for flash and heat.",
    steps: [
      "Start skin prep the week before; avoid new products in the last 7 days.",
      "Use a flash-friendly primer and full-coverage foundation matched in daylight.",
      "Colour-correct dark circles before concealer.",
      "Rich eye look with a deeper crease shade, shimmer lid and defined liner.",
      "Lashes, then waterproof mascara.",
      "Sculpt with contour following your face-shape guide, then blush and highlighter.",
      "Lip liner + long-wear lipstick in a shade that suits your outfit and season.",
      "Set with powder and spray; carry blotting papers and your lipstick.",
    ],
  },
  university: {
    title: "University",
    vibe: "Low-effort, comfortable all-day look under 7 minutes.",
    steps: [
      "Lightweight moisturiser + sunscreen.",
      "Concealer only where needed.",
      "Brow gel and a quick coat of mascara.",
      "Multi-use cream for cheeks and lips.",
      "Pack: blotting papers, lip balm, sunscreen stick to reapply.",
    ],
  },
} as const;
export type OccasionKey = keyof typeof OCCASIONS;

// ---------- Tutorials ----------
export const TUTORIALS = {
  beginner: {
    title: "Beginner basics",
    duration: "10 min",
    steps: [
      "Cleanse, moisturise and apply sunscreen; wait two minutes before makeup.",
      "Apply a small amount of base from the centre of the face outward.",
      "Conceal under eyes and around the nose; blend with a fingertip.",
      "Fill sparse brow areas with light, hair-like strokes.",
      "Curl lashes and apply mascara from root to tip.",
      "Add blush to the apples, smile and blend upward.",
      "Finish with a lip colour from your palette.",
    ],
  },
  eyeliner: {
    title: "Eyeliner",
    duration: "8 min",
    steps: [
      "Rest your elbow on a table for a steady hand.",
      "Draw small dashes along the upper lash line, then connect them.",
      "For a wing: imagine a line from the outer corner of your nose through the outer eye corner.",
      "Draw the wing tip first, then connect it back to the lash line.",
      "Clean up edges with a cotton bud and a little micellar water.",
      "Beginners: start with pencil, smudged — it's forgiving.",
    ],
  },
  eyeshadow: {
    title: "Eyeshadow",
    duration: "12 min",
    steps: [
      "Prime the lid so colour lasts and creases less.",
      "Transition shade (close to your skin, slightly deeper) in the crease with windshield-wiper motions.",
      "Medium shade on the outer third of the lid.",
      "Shimmer or light shade on the centre of the lid; pat with a fingertip.",
      "Deepest shade in the outer corner, blended into the crease.",
      "Light shade on the inner corner and under the brow bone.",
      "Blend edges until there are no harsh lines.",
    ],
  },
  foundation: {
    title: "Foundation",
    duration: "8 min",
    steps: [
      "Swatch 2–3 shades on your jawline in daylight — the one that disappears is your match.",
      "Apply a pea-sized amount to the centre of the face.",
      "Blend outward with a damp sponge (natural) or brush (more coverage).",
      "Build coverage only where needed instead of adding more all over.",
      "Blend down the jawline and onto the neck.",
      "Set the T-zone with a light dusting of powder if you are oily.",
    ],
  },
} as const;
export type TutorialKey = keyof typeof TUTORIALS;

// ---------- Skin routines ----------
export type SkinType = "oily" | "dry" | "combination" | "normal" | "sensitive";
export type Concern = "acne" | "dry" | "oily" | "sensitive" | "pigmentation" | "redness" | "texture" | "dullness" | "fine_lines" | "large_pores";

export type RoutineStep = { key: string; step: string; why: string; look: string };

export function buildRoutine(skinType: SkinType, concerns: Concern[]) {
  const sensitive = skinType === "sensitive" || concerns.includes("sensitive") || concerns.includes("redness");
  const cleanser =
    skinType === "oily" || concerns.includes("acne")
      ? "Gentle foaming or gel cleanser"
      : skinType === "dry"
      ? "Cream or milky non-foaming cleanser"
      : "Gentle low-pH cleanser";
  const moisturiser =
    skinType === "oily" ? "Lightweight gel moisturiser" : skinType === "dry" ? "Rich cream with ceramides" : "Lightweight lotion";

  const am: RoutineStep[] = [
    { key: "am-cleanse", step: skinType === "dry" ? "Rinse with water or a gentle cleanser" : cleanser, why: "Removes overnight oil without stripping.", look: sensitive ? "Fragrance-free, short ingredient list" : "pH-balanced, no harsh sulfates" },
  ];
  if (concerns.includes("pigmentation")) am.push({ key: "am-vitc", step: "Antioxidant serum", why: "Helps even tone and supports sun protection.", look: sensitive ? "Niacinamide or vitamin C derivatives (e.g. ascorbyl glucoside)" : "Vitamin C (ascorbic acid) or niacinamide" });
  else if (concerns.includes("acne") || skinType === "oily") am.push({ key: "am-niacin", step: "Niacinamide serum", why: "Helps regulate oil and calm blemishes.", look: "Niacinamide 4–5%, zinc PCA" });
  else if (skinType === "dry") am.push({ key: "am-hydra", step: "Hydrating serum", why: "Draws water into the skin.", look: "Hyaluronic acid, glycerin, panthenol" });
  am.push({ key: "am-moist", step: moisturiser, why: "Supports the skin barrier.", look: sensitive ? "Ceramides, centella, oat, no fragrance" : "Glycerin, ceramides, squalane" });
  am.push({ key: "am-spf", step: "Broad-spectrum sunscreen SPF 30+", why: "The most important anti-ageing and anti-pigmentation step.", look: sensitive ? "Mineral filters (zinc oxide / titanium dioxide)" : skinType === "oily" ? "Gel or fluid texture, non-comedogenic" : "Any you'll wear daily" });

  const pm: RoutineStep[] = [
    { key: "pm-cleanse", step: "Cleanse (double cleanse if wearing sunscreen/makeup)", why: "Removes sunscreen, makeup and pollution.", look: "Cleansing balm/oil first, then your regular cleanser" },
  ];
  if (concerns.includes("acne")) pm.push({ key: "pm-treat", step: "Acne treatment (alternate nights to start)", why: "Unclogs pores and reduces breakouts.", look: sensitive ? "Azelaic acid 10%" : "Salicylic acid (BHA) 2% or adapalene" });
  else if (concerns.includes("pigmentation")) pm.push({ key: "pm-treat", step: "Brightening treatment", why: "Targets dark spots over time.", look: "Azelaic acid, tranexamic acid, or alpha-arbutin" });
  else if (concerns.includes("texture") && !sensitive) pm.push({ key: "pm-treat", step: "Exfoliant 2–3 nights a week", why: "Smooths texture and dullness.", look: "Lactic or glycolic acid (AHA)" });
  if (!sensitive && skinType !== "dry" && !concerns.includes("acne")) pm.push({ key: "pm-retinoid", step: "Retinoid (2–3 nights a week, build slowly)", why: "Supports cell turnover and texture.", look: "Retinol 0.2–0.3% or retinal" });
  pm.push({ key: "pm-moist", step: skinType === "oily" ? "Light moisturiser" : "Nourishing night cream", why: "Repairs the barrier overnight.", look: "Ceramides, peptides, panthenol" });
  if (skinType === "dry") pm.push({ key: "pm-seal", step: "Seal dry patches (optional)", why: "Reduces overnight water loss.", look: "Squalane or a thin layer of occlusive balm" });

  return { am, pm };
}

export const CONCERN_CARE: Record<"acne" | "dry" | "oily" | "sensitive", { title: string; intro: string; do: string[]; avoid: string[]; ingredients: string[] }> = {
  acne: {
    title: "Acne-prone",
    intro: "Focus on keeping pores clear and the barrier calm — over-scrubbing makes breakouts worse.",
    do: ["Cleanse twice daily with a gentle cleanser", "Introduce one active at a time", "Use non-comedogenic moisturiser and sunscreen", "Change pillowcases often"],
    avoid: ["Picking or squeezing", "Harsh physical scrubs", "Layering multiple strong actives"],
    ingredients: ["Salicylic acid", "Benzoyl peroxide", "Azelaic acid", "Niacinamide", "Adapalene"],
  },
  dry: {
    title: "Dry",
    intro: "Dry skin lacks oil and needs both water (humectants) and lipids to hold it in.",
    do: ["Apply moisturiser on damp skin", "Use lukewarm water", "Add a humidifier in dry weather", "Layer a hydrating serum"],
    avoid: ["Foaming, high-pH cleansers", "Alcohol-heavy toners", "Over-exfoliating"],
    ingredients: ["Hyaluronic acid", "Glycerin", "Ceramides", "Squalane", "Shea butter"],
  },
  oily: {
    title: "Oily",
    intro: "Oily skin still needs moisture — stripping it often makes it produce more oil.",
    do: ["Use gel textures", "Blot instead of re-washing midday", "Use a BHA 2–3 times a week", "Choose non-comedogenic SPF"],
    avoid: ["Skipping moisturiser", "Heavy occlusive creams", "Very hot water"],
    ingredients: ["Niacinamide", "Salicylic acid", "Zinc PCA", "Kaolin clay"],
  },
  sensitive: {
    title: "Sensitive",
    intro: "Keep routines short and fragrance-free; always patch test new products for 48 hours.",
    do: ["Patch test behind the ear or inner arm", "Use mineral sunscreen", "Introduce products one at a time, two weeks apart"],
    avoid: ["Fragrance and essential oils", "Denatured alcohol", "Strong acids and scrubs"],
    ingredients: ["Centella asiatica", "Panthenol", "Allantoin", "Colloidal oat", "Ceramides"],
  },
};

// ---------- Routine conflict checker ----------
export const ACTIVES: { key: string; label: string; match: RegExp }[] = [
  { key: "retinoid", label: "Retinoid (retinol, retinal, adapalene, tretinoin)", match: /retin(ol|al|yl)|adapalene|tretinoin|retinoic/i },
  { key: "aha", label: "AHA (glycolic, lactic, mandelic)", match: /glycolic|lactic acid|mandelic|malic acid|tartaric/i },
  { key: "bha", label: "BHA (salicylic acid)", match: /salicylic|betaine salicylate|willow bark/i },
  { key: "bpo", label: "Benzoyl peroxide", match: /benzoyl peroxide/i },
  { key: "vitc", label: "Vitamin C (ascorbic acid)", match: /ascorbic acid|ascorbyl|vitamin c/i },
  { key: "niacinamide", label: "Niacinamide", match: /niacinamide/i },
  { key: "copper", label: "Copper peptides", match: /copper tripeptide|cu-ghk|copper peptide/i },
  { key: "azelaic", label: "Azelaic acid", match: /azelaic/i },
  { key: "physical", label: "Physical scrub", match: /walnut shell|apricot seed|scrub|jojoba beads/i },
];

export const CONFLICTS: { a: string; b: string; level: "avoid" | "caution"; why: string; fix: string }[] = [
  { a: "retinoid", b: "aha", level: "avoid", why: "Both increase cell turnover — together they often cause irritation and barrier damage.", fix: "Use on alternate nights." },
  { a: "retinoid", b: "bha", level: "avoid", why: "Strong combined exfoliation can lead to dryness and peeling.", fix: "Alternate nights, or BHA in the morning on non-retinoid days." },
  { a: "retinoid", b: "bpo", level: "caution", why: "Benzoyl peroxide can degrade some forms of retinol and adds dryness.", fix: "BPO in the morning, retinoid at night (adapalene is stable with BPO)." },
  { a: "retinoid", b: "physical", level: "avoid", why: "Scrubbing retinoid-treated skin causes micro-irritation.", fix: "Skip scrubs while using retinoids." },
  { a: "aha", b: "bha", level: "caution", why: "Layering two acids raises irritation risk, especially for sensitive skin.", fix: "Use one per routine or alternate days." },
  { a: "vitc", b: "aha", level: "caution", why: "Both are acidic; layering can sting and irritate.", fix: "Vitamin C in the morning, AHA at night." },
  { a: "vitc", b: "bpo", level: "avoid", why: "Benzoyl peroxide can oxidise vitamin C and make it less effective.", fix: "Use on different routines (AM vs PM)." },
  { a: "vitc", b: "copper", level: "caution", why: "Copper ions may destabilise ascorbic acid.", fix: "Use at different times of day." },
  { a: "aha", b: "physical", level: "caution", why: "Over-exfoliation weakens the skin barrier.", fix: "Choose one exfoliation method." },
  { a: "bha", b: "physical", level: "caution", why: "Over-exfoliation weakens the skin barrier.", fix: "Choose one exfoliation method." },
];

// ---------- Ingredient irritants ----------
// EU-regulated fragrance allergens (Reg. 1223/2009 Annex III) and other commonly
// reported irritants. Flags mean "patch test", not "unsafe".
export const IRRITANTS: { match: RegExp; reason: string }[] = [
  { match: /^(parfum|fragrance|aroma)$/i, reason: "Fragrance — a leading cause of cosmetic contact allergy" },
  { match: /alcohol denat|denatured alcohol|sd alcohol/i, reason: "Denatured alcohol — can be drying and irritating at high levels" },
  { match: /^(linalool|limonene|citral|citronellol|geraniol|eugenol|isoeugenol|coumarin|farnesol|benzyl alcohol|benzyl salicylate|benzyl benzoate|benzyl cinnamate|cinnamal|cinnamyl alcohol|amyl cinnamal|amylcinnamyl alcohol|hexyl cinnamal|hydroxycitronellal|anise alcohol|alpha-isomethyl ionone|butylphenyl methylpropional|methyl 2-octynoate|hydroxyisohexyl 3-cyclohexene carboxaldehyde)$/i, reason: "EU-listed fragrance allergen (must be declared on labels)" },
  { match: /evernia (prunastri|furfuracea)/i, reason: "Oak/tree moss extract — EU-listed fragrance allergen" },
  { match: /methylisothiazolinone|methylchloroisothiazolinone/i, reason: "Isothiazolinone preservative — known contact allergen" },
  { match: /dmdm hydantoin|imidazolidinyl urea|diazolidinyl urea|quaternium-15|bronopol|2-bromo-2-nitropropane/i, reason: "Formaldehyde-releasing preservative" },
  { match: /sodium lauryl sulfate/i, reason: "Strong surfactant — can irritate and dry the skin" },
  { match: /\boil\b.*(lavandula|mentha|citrus|peppermint|eucalyptus|cinnamomum)|(lavandula|mentha piperita|citrus .* peel|eucalyptus|cinnamomum).*oil/i, reason: "Essential oil — may irritate sensitive skin" },
  { match: /^menthol$|^camphor$/i, reason: "Cooling agent — can sting sensitive skin" },
  { match: /benzoyl peroxide/i, reason: "Strong acne active — can dry and bleach fabrics" },
  { match: /retinol|retinal|retinyl|tretinoin|adapalene/i, reason: "Retinoid — start slowly; avoid in pregnancy unless your doctor approves" },
  { match: /glycolic acid|salicylic acid|lactic acid/i, reason: "Exfoliating acid — increases sun sensitivity; use SPF" },
  { match: /propylene glycol/i, reason: "Occasionally reported irritant at high concentrations" },
];

export function irritantReason(inci: string) {
  const name = inci.trim();
  for (const r of IRRITANTS) if (r.match.test(name)) return r.reason;
  return null;
}

// Ingredient keywords used to match products to concerns
export const CONCERN_KEYWORDS: Record<string, { include: string[]; exclude?: string[]; label: string }> = {
  acne: { label: "Acne & breakouts", include: ["salicylic acid", "benzoyl peroxide", "azelaic acid", "niacinamide", "zinc pca", "tea tree", "sulfur", "adapalene"] },
  dry: { label: "Dryness", include: ["hyaluronic", "glycerin", "ceramide", "squalane", "shea butter", "urea", "panthenol"] },
  oily: { label: "Oiliness", include: ["niacinamide", "salicylic acid", "zinc pca", "kaolin", "bentonite"] },
  sensitive: { label: "Sensitive skin", include: ["centella", "panthenol", "allantoin", "avena sativa", "ceramide", "bisabolol"], exclude: ["parfum", "fragrance", "alcohol denat"] },
  pigmentation: { label: "Dark spots & uneven tone", include: ["ascorbic acid", "ascorbyl", "niacinamide", "tranexamic acid", "azelaic acid", "arbutin", "kojic acid", "licorice"] },
  dullness: { label: "Dullness & radiance", include: ["ascorbic acid", "ascorbyl", "niacinamide", "lactic acid", "glycolic acid", "hyaluronic", "licorice"] },
  redness: { label: "Redness & soothing", include: ["centella", "azelaic acid", "niacinamide", "panthenol", "allantoin", "ceramide", "oat"], exclude: ["parfum", "fragrance", "alcohol denat"] },
  fine_lines: { label: "Fine lines & peptides", include: ["retinol", "retinal", "peptide", "hyaluronic", "ceramide", "niacinamide", "ascorbic acid"] },
  large_pores: { label: "Large pores & texture", include: ["niacinamide", "salicylic acid", "zinc pca", "retinol", "kaolin", "azelaic acid"] },
  sun: { label: "Sun protection", include: ["zinc oxide", "titanium dioxide", "avobenzone", "octocrylene", "homosalate", "ethylhexyl methoxycinnamate", "bis-ethylhexyloxyphenol", "tinosorb"] },
};

export const BUDGETS = {
  low: { label: "Under PKR 1,500", max: 1500 },
  mid: { label: "PKR 1,500 – 4,000", max: 4000 },
  high: { label: "PKR 4,000+", max: Infinity },
} as const;
export type Budget = keyof typeof BUDGETS;

export const AI_LABEL = "Estimate, not a medical diagnosis";
