import type { Concern, SkinType } from "./beauty-data";

export type RoutineMode = "daily" | "morning" | "night" | "weekly" | "beginner" | "glass_skin" | "brightening";

export type StepCategory =
  | "Cleanser"
  | "Toner / Essence"
  | "Serum"
  | "Treatment"
  | "Moisturizer"
  | "Eye Care"
  | "Sunscreen"
  | "Lip Care"
  | "Spot Care"
  | "Weekly Care";

export type ExpandedStep = {
  key: string;
  category: StepCategory;
  step: string;
  why: string;
  look: string;
  /** Shows the pregnancy/breastfeeding/prescription doctor notice beside retinoids and strong acids. */
  doctorNotice?: boolean;
  /** Optional timing or frequency tag, e.g. "Night only · 2–3×/week". */
  timing?: string;
};

export type RoutineGroup = {
  id: string;
  title: string;
  subtitle: string;
  icon: "sun" | "moon" | "sparkle";
  tint: string;
  steps: ExpandedStep[];
};

export type RoutinePlan = {
  mode: RoutineMode;
  heading: string;
  intro: string;
  groups: RoutineGroup[];
  safetyNotes: string[];
  alternateSchedule?: { night: string; focus: string }[];
  warningBanner?: { title: string; body: string };
  /** Keyword / concern filter used to fetch real matching DB products (never invented). */
  dbQuery: { concern?: string; category?: string; label: string };
};

export const DOCTOR_NOTICE_TEXT =
  "Pregnant, breastfeeding or on prescription treatment? Talk to your doctor first.";

export const ROUTINE_MODES: { id: RoutineMode; label: string; badge?: string }[] = [
  { id: "daily", label: "Morning & Night" },
  { id: "morning", label: "Morning" },
  { id: "night", label: "Night" },
  { id: "weekly", label: "Weekly" },
  { id: "beginner", label: "Beginner (3 steps)" },
  { id: "glass_skin", label: "Korean Glass Skin", badge: "Hydration" },
  { id: "brightening", label: "Brightening & Even Tone", badge: "Tone" },
];

export const EXPANDED_CONCERNS: { v: Concern; label: string }[] = [
  { v: "acne", label: "Acne" },
  { v: "pigmentation", label: "Pigmentation" },
  { v: "dullness", label: "Dullness" },
  { v: "dry", label: "Dryness" },
  { v: "redness", label: "Redness" },
  { v: "fine_lines", label: "Fine lines" },
  { v: "large_pores", label: "Large pores" },
  { v: "oily", label: "Oiliness" },
  { v: "sensitive", label: "Sensitivity" },
];

function isSensitiveSkin(skinType: SkinType, concerns: Concern[]) {
  return skinType === "sensitive" || concerns.includes("sensitive") || concerns.includes("redness");
}

function cleanserFor(skinType: SkinType, concerns: Concern[]) {
  if (skinType === "oily" || concerns.includes("acne") || concerns.includes("large_pores")) {
    return "Gentle gel or low-pH foaming cleanser";
  }
  if (skinType === "dry" || concerns.includes("dry")) {
    return "Creamy or milky non-foaming cleanser";
  }
  return "Gentle pH-balanced cleanser";
}

function moisturizerFor(skinType: SkinType, concerns: Concern[]) {
  if (skinType === "oily") return "Lightweight oil-free gel moisturizer";
  if (skinType === "dry" || concerns.includes("dry")) return "Rich barrier cream with ceramides";
  if (skinType === "sensitive" || concerns.includes("redness")) return "Fragrance-free soothing barrier lotion";
  return "Balanced ceramide lotion";
}

function spfLookFor(skinType: SkinType, sensitive: boolean) {
  if (sensitive) return "Mineral / gentle filters (zinc oxide, titanium dioxide), fragrance-free SPF 30–50";
  if (skinType === "oily") return "Lightweight gel or fluid broad-spectrum SPF 30–50, non-comedogenic";
  return "Broad-spectrum SPF 30–50 you enjoy wearing and reapplying daily";
}

function buildMorningSteps(skinType: SkinType, concerns: Concern[], prefix = "am"): ExpandedStep[] {
  const sensitive = isSensitiveSkin(skinType, concerns);
  const steps: ExpandedStep[] = [
    {
      key: `${prefix}-cleanse`,
      category: "Cleanser",
      step: skinType === "dry" ? "Lukewarm water rinse or milky cleanser" : cleanserFor(skinType, concerns),
      why: "Clears overnight sweat and oil without stripping your skin barrier.",
      look: sensitive ? "Fragrance-free, sulfate-free, short ingredient list" : "pH-balanced gentle surfactants, glycerin",
    },
  ];

  if (skinType === "dry" || concerns.includes("dry") || concerns.includes("redness")) {
    steps.push({
      key: `${prefix}-toner`,
      category: "Toner / Essence",
      step: "Hydrating soothing toner",
      why: "Adds a lightweight layer of water and calms tightness before serums.",
      look: "Glycerin, panthenol, centella asiatica, alcohol-free",
    });
  }

  if (concerns.includes("pigmentation") || concerns.includes("dullness")) {
    steps.push({
      key: `${prefix}-vitc`,
      category: "Serum",
      step: "Vitamin C antioxidant serum",
      why: "Brightens dullness, supports even tone and boosts daytime UV defense.",
      look: sensitive
        ? "Gentle vitamin C derivative (ascorbyl glucoside or MAP) or niacinamide"
        : "Vitamin C (L-ascorbic acid or derivatives) with ferulic/vitamin E",
      timing: "Morning",
    });
  } else if (concerns.includes("acne") || concerns.includes("large_pores") || skinType === "oily") {
    steps.push({
      key: `${prefix}-niacin`,
      category: "Serum",
      step: "Niacinamide balancing serum",
      why: "Helps regulate excess shine, calm redness and refine the look of pores.",
      look: "Niacinamide (gentle 4–5% works well without irritation), zinc PCA",
    });
  } else if (concerns.includes("fine_lines")) {
    steps.push({
      key: `${prefix}-peptides`,
      category: "Serum",
      step: "Peptide + hyaluronic acid serum",
      why: "Plumps dehydration lines and supports skin elasticity through the day.",
      look: "Multi-peptides, hyaluronic acid, glycerin",
    });
  } else {
    steps.push({
      key: `${prefix}-hydra`,
      category: "Serum",
      step: "Hydrating serum",
      why: "Draws water into the upper skin layers for comfortable bounce.",
      look: "Hyaluronic acid, glycerin, panthenol",
    });
  }

  if (concerns.includes("fine_lines") || skinType === "dry") {
    steps.push({
      key: `${prefix}-eye`,
      category: "Eye Care",
      step: "Gentle hydrating eye cream",
      why: "Cushions delicate under-eye skin against dryness and creasing.",
      look: "Peptides, ceramides, squalane, fragrance-free",
    });
  }

  steps.push({
    key: `${prefix}-moist`,
    category: "Moisturizer",
    step: moisturizerFor(skinType, concerns),
    why: "Locks in hydration and reinforces the protective lipid barrier.",
    look: sensitive ? "Ceramides, colloidal oat, centella, panthenol" : "Ceramides, glycerin, squalane",
  });

  steps.push({
    key: `${prefix}-spf`,
    category: "Sunscreen",
    step: "Broad-spectrum sunscreen SPF 30+",
    why: "Essential every morning to prevent sunburn, uneven tone and premature fine lines.",
    look: spfLookFor(skinType, sensitive),
    timing: "Every morning · reapply outdoors",
  });

  steps.push({
    key: `${prefix}-lip`,
    category: "Lip Care",
    step: "Nourishing lip balm (SPF if outdoors)",
    why: "Keeps lips soft and shielded from wind and UV exposure.",
    look: "Petrolatum, shea butter, ceramides, lanolin or SPF lip balm",
  });

  return steps;
}

function buildNightSteps(skinType: SkinType, concerns: Concern[], prefix = "pm"): { steps: ExpandedStep[]; hasRetinoid: boolean; hasAcid: boolean } {
  const sensitive = isSensitiveSkin(skinType, concerns);
  let hasRetinoid = false;
  let hasAcid = false;

  const steps: ExpandedStep[] = [
    {
      key: `${prefix}-cleanse`,
      category: "Cleanser",
      step: "Cleanse (double cleanse if wearing SPF or makeup)",
      why: "Dissolves sunscreen, makeup and daily grime so treatments absorb evenly.",
      look: "Fragrance-free cleansing oil/balm or micellar water, then your gentle cleanser",
    },
  ];

  if (concerns.includes("acne") || concerns.includes("large_pores")) {
    hasAcid = !sensitive;
    steps.push({
      key: `${prefix}-acne-treat`,
      category: "Treatment",
      step: sensitive ? "Azelaic acid soothing treatment" : "Salicylic acid (BHA) pore treatment",
      why: sensitive
        ? "Calms blemish-prone, redness-prone skin gently without harsh peeling."
        : "Oil-soluble exfoliation clears congested pores and helps reduce breakouts.",
      look: sensitive ? "Azelaic acid, centella, niacinamide" : "Salicylic acid (BHA) leave-on serum or toner",
      doctorNotice: !sensitive,
      timing: sensitive ? "Night · gentle daily or alternate nights" : "Night · 2–3×/week (do not layer with retinol)",
    });
  } else if (concerns.includes("pigmentation") || concerns.includes("dullness")) {
    hasAcid = !sensitive;
    steps.push({
      key: `${prefix}-tone-treat`,
      category: "Treatment",
      step: sensitive ? "Azelaic acid or alpha arbutin serum" : "Azelaic acid or gentle AHA (lactic / mandelic)",
      why: "Gradually helps fade dark marks and smooth dull surface buildup.",
      look: sensitive ? "Azelaic acid, alpha arbutin, niacinamide" : "Lactic acid, mandelic acid (AHA) or azelaic acid",
      doctorNotice: !sensitive,
      timing: sensitive ? "Night" : "Night · 2×/week (alternate with retinol if used)",
    });
  }

  if (concerns.includes("fine_lines") || (!sensitive && (concerns.includes("large_pores") || concerns.includes("pigmentation") || skinType === "normal" || skinType === "combination"))) {
    hasRetinoid = true;
    steps.push({
      key: `${prefix}-retinoid`,
      category: "Treatment",
      step: sensitive ? "Gentle peptide or bakuchiol alternative (or low-strength retinol)" : "Retinol / retinoid serum",
      why: "Encourages gradual skin renewal and softens fine lines and uneven texture.",
      look: sensitive ? "Peptides, bakuchiol, or encapsulated low-strength retinol" : "Low-strength retinol or retinaldehyde in a soothing base",
      doctorNotice: true,
      timing: "Night only · start 2×/week · wear SPF next morning",
    });
  }

  if (concerns.includes("redness") && !hasRetinoid && !hasAcid) {
    steps.push({
      key: `${prefix}-calm`,
      category: "Serum",
      step: "Barrier-calming serum",
      why: "Soothes visible flushing and strengthens sensitive skin overnight.",
      look: "Azelaic acid (gentle), centella asiatica, panthenol, madecassoside",
    });
  }

  if (concerns.includes("acne")) {
    steps.push({
      key: `${prefix}-spot`,
      category: "Spot Care",
      step: "Blemish spot patch or gentle spot treatment (as needed)",
      why: "Protects active spots from picking and absorbs excess fluid overnight.",
      look: "Hydrocolloid pimple patches or gentle sulfur/salicylic spot gel",
    });
  }

  steps.push({
    key: `${prefix}-moist`,
    category: "Moisturizer",
    step: skinType === "oily" ? "Lightweight ceramide night gel-cream" : "Nourishing barrier night cream",
    why: "Supports overnight barrier recovery and prevents dryness from actives.",
    look: "Ceramides, cholesterol, fatty acids, peptides, panthenol",
  });

  if (skinType === "dry" || concerns.includes("dry")) {
    steps.push({
      key: `${prefix}-lip-seal`,
      category: "Lip Care",
      step: "Overnight lip mask + optional dry-patch balm",
      why: "Reduces overnight water loss on lips and flaky patches.",
      look: "Squalane, shea butter, petrolatum lip mask",
    });
  }

  return { steps, hasRetinoid, hasAcid };
}

export function buildExpandedRoutine(
  mode: RoutineMode,
  skinType: SkinType,
  concerns: Concern[],
  glassVariant: "oily" | "dry" | "sensitive" = skinType === "oily" ? "oily" : skinType === "sensitive" ? "sensitive" : "dry"
): RoutinePlan {
  const sensitive = isSensitiveSkin(skinType, concerns);
  const primaryConcern = concerns[0];
  const baseSafety = [
    "Patch test every new product on your inner arm or jawline for 24–48 hours before full-face use.",
    "Introduce only one new active at a time so you can spot what works or irritates.",
    "Always apply broad-spectrum sunscreen SPF 30+ every morning, especially when using retinoids or exfoliating acids.",
  ];

  // 1. Beginner (3 steps)
  if (mode === "beginner") {
    return {
      mode,
      heading: "Beginner 3-step routine",
      intro: "Simple, sustainable daily habits that protect your barrier before adding stronger actives.",
      groups: [
        {
          id: "beg-am",
          title: "Morning (3 steps)",
          subtitle: "Cleanse, hydrate & protect",
          icon: "sun",
          tint: "from-[#FFF1E6] to-white",
          steps: [
            {
              key: "beg-am-cleanse",
              category: "Cleanser",
              step: cleanserFor(skinType, concerns),
              why: "Gently refreshes skin without leaving it tight or squeaky.",
              look: "pH-balanced, fragrance-free gentle cleanser",
            },
            {
              key: "beg-am-moist",
              category: "Moisturizer",
              step: moisturizerFor(skinType, concerns),
              why: "Keeps your skin barrier resilient and comfortable all day.",
              look: "Glycerin, ceramides, panthenol",
            },
            {
              key: "beg-am-spf",
              category: "Sunscreen",
              step: "Broad-spectrum sunscreen SPF 30+",
              why: "Protects against UV damage, dark spots and premature ageing.",
              look: spfLookFor(skinType, sensitive),
              timing: "Every morning",
            },
          ],
        },
        {
          id: "beg-pm",
          title: "Night (2–3 steps)",
          subtitle: "Remove SPF & repair overnight",
          icon: "moon",
          tint: "from-blush to-white",
          steps: [
            {
              key: "beg-pm-cleanse",
              category: "Cleanser",
              step: "Thorough gentle cleanse",
              why: "Removes sunscreen, oil and pollution before sleep.",
              look: "Cleansing balm/micellar water if wearing makeup + gentle cleanser",
            },
            {
              key: "beg-pm-moist",
              category: "Moisturizer",
              step: moisturizerFor(skinType, concerns),
              why: "Replenishes moisture while your skin repairs itself overnight.",
              look: "Ceramides, hyaluronic acid, oat or squalane",
            },
            {
              key: "beg-pm-lip",
              category: "Lip Care",
              step: "Simple lip balm (optional)",
              why: "Prevents overnight dryness and chapping.",
              look: "Unscented balm with shea butter or petrolatum",
            },
          ],
        },
      ],
      safetyNotes: [
        ...baseSafety,
        "Stick with these 3 core steps for 2–3 weeks before adding a targeted serum.",
      ],
      dbQuery: { concern: primaryConcern ?? (skinType === "oily" ? "oily" : skinType === "dry" ? "dry" : "sensitive"), label: `${skinType} beginner essentials` },
    };
  }

  // 2. Weekly routine
  if (mode === "weekly") {
    return {
      mode,
      heading: "Weekly boost & recovery routine",
      intro: "Add 1–2 gentle weekly steps on non-retinoid evenings to refresh texture, calm pores and deeply hydrate.",
      groups: [
        {
          id: "wk-exfoliate",
          title: "Once or twice weekly · Gentle exfoliation",
          subtitle: "Skip on retinoid nights",
          icon: "sparkle",
          tint: "from-[#FCE8EF] to-white",
          steps: [
            {
              key: "wk-exf",
              category: "Weekly Care",
              step: sensitive
                ? "Ultra-gentle PHA or enzyme exfoliant (1×/week max)"
                : skinType === "oily" || concerns.includes("acne") || concerns.includes("large_pores")
                ? "Salicylic acid (BHA) exfoliant (1–2×/week)"
                : "Lactic or mandelic acid (AHA) exfoliant (1–2×/week)",
              why: "Loosens dead surface cells gently without harsh physical scrubbing.",
              look: sensitive ? "Gluconolactone (PHA), lactobionic acid, or gentle oat enzyme" : skinType === "oily" ? "Salicylic acid (BHA)" : "Lactic acid or mandelic acid (AHA)",
              doctorNotice: !sensitive,
              timing: "Night only · never combine with retinol",
            },
            {
              key: "wk-mask",
              category: "Weekly Care",
              step: skinType === "oily" || concerns.includes("large_pores")
                ? "Gentle kaolin clay mask on T-zone (1×/week)"
                : "Hydrating sheet mask or soothing gel mask (1–2×/week)",
              why: skinType === "oily"
                ? "Absorbs excess oil without over-drying cheeks."
                : "Floods the barrier with humectants for plump, calm skin.",
              look: skinType === "oily" ? "Kaolin clay, niacinamide, centella (rinse before cracking dry)" : "Hyaluronic acid, glycerin, centella, panthenol",
            },
            {
              key: "wk-barrier",
              category: "Moisturizer",
              step: "Barrier recovery night (2+ nights/week)",
              why: "Giving skin active-free nights keeps irritation away and glow consistent.",
              look: "Ceramides, panthenol, peptides, squalane",
            },
            {
              key: "wk-eye-lip",
              category: "Eye Care",
              step: "Hydrating eye patches + overnight lip mask",
              why: "Extra comfort for thinner skin around eyes and lips.",
              look: "Peptides, hyaluronic acid, shea butter, fragrance-free",
            },
          ],
        },
      ],
      safetyNotes: [
        ...baseSafety,
        "Never stack chemical exfoliants (AHA/BHA) and retinol on the same evening — space them on alternate nights.",
        "Avoid gritty walnut or apricot scrubs, which can cause micro-irritation.",
      ],
      alternateSchedule: [
        { night: "Night 1", focus: "Gentle exfoliation (AHA or BHA) + barrier moisturizer" },
        { night: "Night 2", focus: "Recovery night — hydrating serum + ceramide cream only" },
        { night: "Night 3", focus: "Retinoid night (if used) + nourishing cream" },
        { night: "Night 4", focus: "Recovery + hydrating mask" },
      ],
      dbQuery: { concern: primaryConcern ?? "dry", category: "mask", label: "masks & gentle weekly care" },
    };
  }

  // 3. Korean Glass Skin routine
  if (mode === "glass_skin") {
    const v = glassVariant;
    return {
      mode,
      heading: `Korean Glass Skin routine (${v.charAt(0).toUpperCase() + v.slice(1)} skin version)`,
      intro:
        "Glass skin is about deep hydration, a healthy barrier, and gentle consistency — not poreless perfection. Real skin has natural texture, and results vary by skin type and climate.",
      groups: [
        {
          id: "glass-am",
          title: "Morning · Dewy Hydration & SPF",
          subtitle: "Thin hydrating layers + barrier lock",
          icon: "sun",
          tint: "from-[#FFF1E6] to-white",
          steps: [
            {
              key: `glass-${v}-am-cleanse`,
              category: "Cleanser",
              step: v === "oily" ? "Gentle low-pH gel cleanser" : "Water rinse or milky low-pH cleanser",
              why: "Preserves natural lipids so hydration layers absorb smoothly.",
              look: "Low-pH amino-acid or milky cleanser, fragrance-free",
            },
            {
              key: `glass-${v}-am-toner`,
              category: "Toner / Essence",
              step: v === "oily" ? "1–2 light layers of watery hydrating toner/essence" : "2–3 patted layers of hydrating toner & essence",
              why: "Multi-layering thin humectants delivers bounce without heavy grease.",
              look: v === "sensitive" ? "Centella, panthenol, beta-glucan, fragrance-free" : "Hyaluronic acid, glycerin, rice extract, snail mucin or fermented essence",
            },
            {
              key: `glass-${v}-am-serum`,
              category: "Serum",
              step: v === "oily" ? "Lightweight hyaluronic + niacinamide serum" : "Plumping hydrating serum",
              why: "Binds moisture to the skin surface for a healthy, light-reflecting finish.",
              look: v === "sensitive" ? "Panthenol, madecassoside, hyaluronic acid" : "Multi-weight hyaluronic acid, peptides, niacinamide",
            },
            {
              key: `glass-${v}-am-moist`,
              category: "Moisturizer",
              step: v === "oily" ? "Breathable gel-cream moisturizer" : v === "dry" ? "Ceramide dew cream" : "Soothing barrier emulsion",
              why: "Seals in water layers so hydration doesn't evaporate.",
              look: v === "oily" ? "Gel-cream with glycerin, green tea, squalane" : "Ceramides, squalane, panthenol, shea/plant lipids",
            },
            {
              key: `glass-${v}-am-spf`,
              category: "Sunscreen",
              step: "Hydrating broad-spectrum sunscreen SPF 30–50",
              why: "Shields collagen and barrier lipids — daily SPF is non-negotiable for long-term radiance.",
              look: v === "sensitive" ? "Gentle mineral or sensitive-tested fluid SPF" : "Lightweight dewy Korean-style or non-greasy gel SPF",
              timing: "Every morning",
            },
          ],
        },
        {
          id: "glass-pm",
          title: "Night & Weekly · Double Cleanse & Plump",
          subtitle: "Melt SPF cleanly + weekly glow ritual",
          icon: "moon",
          tint: "from-blush to-white",
          steps: [
            {
              key: `glass-${v}-pm-oil`,
              category: "Cleanser",
              step: v === "sensitive" ? "Step 1: Fragrance-free cleansing balm or micellar water" : "Step 1: Lightweight oil or balm cleanser",
              why: "Emulsifies sunscreen and sebum gently without tugging.",
              look: "Emulsifying cleansing oil/balm, no essential oils",
            },
            {
              key: `glass-${v}-pm-foam`,
              category: "Cleanser",
              step: "Step 2: Gentle low-pH water-based cleanser",
              why: "Leaves pores fresh while keeping the acid mantle calm.",
              look: "Mild sulfate-free gel or milk cleanser",
            },
            {
              key: `glass-${v}-pm-essence`,
              category: "Toner / Essence",
              step: "Hydrating toner + essence on damp skin",
              why: "Applying humectants to damp skin maximizes overnight water retention.",
              look: "Glycerin, beta-glucan, panthenol, rice or centella extract",
            },
            {
              key: `glass-${v}-pm-moist`,
              category: "Moisturizer",
              step: v === "oily" ? "Gel moisturizer" : "Rich barrier moisturizer",
              why: "Repairs the skin barrier overnight for soft morning bounce.",
              look: "Ceramides, peptides, centella, squalane",
            },
            {
              key: `glass-${v}-wk-exf`,
              category: "Weekly Care",
              step: v === "sensitive" ? "Weekly: Mild PHA toner (1×/week max) + soothing sheet mask" : "Weekly: Gentle exfoliation (1×/week) + hydrating sheet mask",
              why: "Smooths dull surface flakes gently and tops up deep hydration.",
              look: v === "oily" ? "Gentle BHA/PHA + hydrating centella sheet mask" : "Gentle lactic acid or PHA + hyaluronic/ceramide sheet mask",
              doctorNotice: v !== "sensitive",
              timing: "1×/week at night",
            },
          ],
        },
      ],
      safetyNotes: [
        "Glass skin is a hydration and barrier goal — pores and natural texture are completely normal.",
        v === "oily"
          ? "For oily skin, stick to watery layers and oil-free gel textures so pores stay comfortable."
          : v === "sensitive"
          ? "For sensitive skin, keep layers fragrance-free and skip strong exfoliating acids."
          : "For dry skin, apply toner/serum on slightly damp skin and seal with ceramides.",
        ...baseSafety,
      ],
      dbQuery: { concern: v === "oily" ? "oily" : v === "sensitive" ? "sensitive" : "dry", label: `hydrating barrier products (${v} skin)` },
    };
  }

  // 4. Brightening & Even Tone routine
  if (mode === "brightening") {
    return {
      mode,
      heading: "Brightening & Even Tone routine",
      intro:
        "Designed to revive dullness, fade post-blemish dark spots and support an even, healthy-looking complexion. No safe cosmetic product changes your natural skin colour — gentle consistency and daily sunscreen make the biggest difference.",
      warningBanner: {
        title: "Important safety warning — avoid unregulated whitening products",
        body: "Avoid unregulated 'whitening' creams, bleaching products or injections, and any product that may contain hidden steroids, hydroquinone without supervision, or mercury — they can thin skin and cause rebound pigmentation or serious harm. For stubborn pigmentation or melasma, please see a qualified dermatologist.",
      },
      groups: [
        {
          id: "bright-am",
          title: "Morning · Antioxidants & Strict Sun Protection",
          subtitle: "Sunscreen is step #1 for even tone",
          icon: "sun",
          tint: "from-[#FFF1E6] to-white",
          steps: [
            {
              key: "bright-am-cleanse",
              category: "Cleanser",
              step: cleanserFor(skinType, concerns),
              why: "Preps skin cleanly without triggering post-inflammatory irritation.",
              look: "Gentle pH-balanced cleanser, fragrance-free",
            },
            {
              key: "bright-am-vitc",
              category: "Serum",
              step: "Vitamin C serum (morning antioxidant)",
              why: "Helps brighten dullness and interferes with uneven pigment pathways while backing up SPF.",
              look: sensitive
                ? "Gentle vitamin C derivative (ascorbyl glucoside / SAP) or niacinamide"
                : "Vitamin C (L-ascorbic acid or ethylated ascorbic acid)",
              timing: "Morning",
            },
            {
              key: "bright-am-moist",
              category: "Moisturizer",
              step: moisturizerFor(skinType, concerns),
              why: "A calm, hydrated barrier heals dark spots faster with less rebound redness.",
              look: "Niacinamide, ceramides, licorice root extract, glycerin",
            },
            {
              key: "bright-am-spf",
              category: "Sunscreen",
              step: "Broad-spectrum SPF 30–50 (MOST IMPORTANT STEP)",
              why: "UV rays darken spots immediately — without daily sunscreen, brightening actives cannot work effectively.",
              look: sensitive ? "Mineral zinc oxide / tinted iron-oxide SPF (helps against visible light too)" : "Broad-spectrum SPF 50, reapply every 2–3 hrs outdoors",
              timing: "Every single morning",
            },
          ],
        },
        {
          id: "bright-pm",
          title: "Night · Gentle Tone-Evening Actives",
          subtitle: "Alternate actives — never over-exfoliate",
          icon: "moon",
          tint: "from-blush to-white",
          steps: [
            {
              key: "bright-pm-cleanse",
              category: "Cleanser",
              step: "Double cleanse to remove sunscreen completely",
              why: "Clean skin lets tone-evening serums absorb gently and evenly.",
              look: "Cleansing oil/micellar water + gentle cleanser",
            },
            {
              key: "bright-pm-niacin-arbutin",
              category: "Serum",
              step: "Niacinamide or Alpha Arbutin serum",
              why: "Gentle daily tone-evening ingredients that help reduce the look of uneven spots without irritation.",
              look: "Niacinamide (4–5%), alpha arbutin, or licorice root",
              timing: "Night · gentle enough for regular use",
            },
            {
              key: "bright-pm-azelaic",
              category: "Treatment",
              step: sensitive ? "Azelaic acid (gentle nights)" : "Azelaic acid OR gentle AHA (lactic / mandelic acid)",
              why: "Azelaic acid calms post-acne marks and redness; gentle AHA lifts dull surface cells.",
              look: sensitive ? "Azelaic acid in a soothing cream/serum" : "Azelaic acid or mild lactic/mandelic acid (AHA)",
              doctorNotice: !sensitive,
              timing: sensitive ? "2–3 nights/week" : "AHA 1–2 nights/week; azelaic on other nights",
            },
            {
              key: "bright-pm-moist",
              category: "Moisturizer",
              step: "Barrier-supporting night moisturizer",
              why: "Irritation can worsen dark spots on deeper and medium skin tones, so barrier care is essential.",
              look: "Ceramides, panthenol, centella, squalane",
            },
          ],
        },
      ],
      safetyNotes: [
        "No skincare product can or should change your natural skin tone — focus on healthy radiance, clarity and even tone.",
        "Use Vitamin C in the morning, and alternate gentle AHA with azelaic acid at night rather than stacking strong acids together.",
        "Reapply sunscreen outdoors — UV exposure quickly reverses progress on dark spots.",
        ...baseSafety,
      ],
      alternateSchedule: [
        { night: "Mon / Thu", focus: "Gentle AHA (lactic or mandelic) + barrier moisturizer" },
        { night: "Tue / Fri / Sun", focus: "Niacinamide or alpha arbutin + azelaic acid + moisturizer" },
        { night: "Wed / Sat", focus: "Recovery night — hydrating serum + ceramide cream only" },
      ],
      dbQuery: { concern: "pigmentation", label: "brightening & dark-spot friendly products" },
    };
  }

  // 5. Daily / Morning / Night personalized routines
  const am = buildMorningSteps(skinType, concerns, "am");
  const pmResult = buildNightSteps(skinType, concerns, "pm");
  const groups: RoutineGroup[] = [];
  if (mode === "daily" || mode === "morning") {
    groups.push({
      id: "daily-am",
      title: "Morning",
      subtitle: "Protect, hydrate & brighten",
      icon: "sun",
      tint: "from-[#FFF1E6] to-white",
      steps: am,
    });
  }
  if (mode === "daily" || mode === "night") {
    groups.push({
      id: "daily-pm",
      title: "Night",
      subtitle: "Cleanse, treat & repair",
      icon: "moon",
      tint: "from-blush to-white",
      steps: pmResult.steps,
    });
  }

  const safetyNotes = [...baseSafety];
  if (pmResult.hasRetinoid) {
    safetyNotes.unshift("Retinoids are for night use only — start 2 nights a week, moisturize generously, and wear sunscreen the next morning.");
  }
  if (pmResult.hasRetinoid && pmResult.hasAcid) {
    safetyNotes.unshift("Do not use retinol/retinoids and AHA/BHA exfoliating acids on the same night — alternate them to protect your barrier.");
  }

  return {
    mode,
    heading: mode === "morning" ? "Your morning glow routine" : mode === "night" ? "Your night repair routine" : "Your personalized AM & PM routine",
    intro: "Ingredient-first guidance tailored to your skin type and concerns. Start slow and listen to your skin barrier.",
    groups,
    safetyNotes,
    alternateSchedule:
      pmResult.hasRetinoid && pmResult.hasAcid
        ? [
            { night: "Night 1", focus: "Exfoliating acid (BHA/AHA) + gentle moisturizer" },
            { night: "Night 2", focus: "Retinol / retinoid + nourishing barrier cream" },
            { night: "Night 3", focus: "Recovery night — cleanser + hydrating serum + ceramide moisturizer" },
          ]
        : undefined,
    dbQuery: { concern: primaryConcern ?? (skinType === "oily" ? "oily" : skinType === "dry" ? "dry" : "sensitive"), label: `${skinType} routine matches` },
  };
}
