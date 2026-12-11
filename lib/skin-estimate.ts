import type { Concern, SkinType } from "./beauty-data";

export type QuizAnswers = {
  afterWash?: "tight" | "comfortable" | "tzone" | "allover";
  midday?: "flaky" | "fine" | "tzone" | "allover";
  breakouts?: "rarely" | "sometimes" | "often";
  breakoutType?: "none" | "clogged" | "bumps" | "deep" | "marks";
  reactions?: "never" | "sometimes" | "often";
  spots?: "no" | "yes";
  pores?: "small" | "nose" | "large";
  // 4 quick acne-pattern questions
  blemishPain?: "no" | "mild" | "painful";
  blemishPus?: "none" | "clogged" | "pus";
  blemishDuration?: "occasional" | "weeks" | "months";
  blemishCycle?: "no" | "yes" | "na";
};

export const QUIZ: { key: keyof QuizAnswers; q: string; options: { v: string; label: string }[] }[] = [
  { key: "afterWash", q: "About an hour after washing (no products), your skin feels…", options: [
    { v: "tight", label: "Tight or flaky" }, { v: "comfortable", label: "Comfortable" }, { v: "tzone", label: "Shiny on forehead & nose" }, { v: "allover", label: "Shiny all over" } ] },
  { key: "midday", q: "By midday, your face is usually…", options: [
    { v: "flaky", label: "Dry or rough patches" }, { v: "fine", label: "Pretty balanced" }, { v: "tzone", label: "Oily T-zone, normal cheeks" }, { v: "allover", label: "Oily everywhere" } ] },
  { key: "pores", q: "Your pores are…", options: [
    { v: "small", label: "Barely visible" }, { v: "nose", label: "Visible on the nose" }, { v: "large", label: "Visible across the face" } ] },
  { key: "breakouts", q: "How often do you get breakouts?", options: [
    { v: "rarely", label: "Rarely" }, { v: "sometimes", label: "Sometimes" }, { v: "often", label: "Often" } ] },
  { key: "breakoutType", q: "If you get blemishes or marks, what do you notice most?", options: [
    { v: "none", label: "Rarely any" },
    { v: "clogged", label: "Blackheads / whiteheads" },
    { v: "bumps", label: "Red pimples" },
    { v: "deep", label: "Deep or tender bumps" },
    { v: "marks", label: "Dark post-acne marks" },
  ] },
  { key: "reactions", q: "Does your skin sting, itch or redden with new products?", options: [
    { v: "never", label: "Never" }, { v: "sometimes", label: "Sometimes" }, { v: "often", label: "Often" } ] },
  { key: "spots", q: "Do you have dark spots or uneven tone you'd like to improve?", options: [
    { v: "no", label: "Not really" }, { v: "yes", label: "Yes" } ] },
];

export const ACNE_QUICK_QUESTIONS: { key: "blemishPain" | "blemishPus" | "blemishDuration" | "blemishCycle"; q: string; options: { v: string; label: string }[] }[] = [
  {
    key: "blemishPain",
    q: "Are any spots painful, deep or tender to touch?",
    options: [
      { v: "no", label: "Not painful" },
      { v: "mild", label: "Mildly tender" },
      { v: "painful", label: "Painful / deep" },
    ],
  },
  {
    key: "blemishPus",
    q: "Do spots look pus-filled or mostly clogged pores?",
    options: [
      { v: "none", label: "Neither / rarely" },
      { v: "clogged", label: "Blackheads / whiteheads" },
      { v: "pus", label: "Red or pus-filled" },
    ],
  },
  {
    key: "blemishDuration",
    q: "How long have breakouts been lasting?",
    options: [
      { v: "occasional", label: "Occasional (days)" },
      { v: "weeks", label: "A few weeks" },
      { v: "months", label: "Months / persistent or scarring" },
    ],
  },
  {
    key: "blemishCycle",
    q: "Do breakouts get worse before periods (often chin/jawline)?",
    options: [
      { v: "no", label: "No" },
      { v: "yes", label: "Yes, flares cyclically" },
      { v: "na", label: "Not applicable" },
    ],
  },
];

export type IssueGuideKey =
  | "clogged"
  | "bumps"
  | "hormonal"
  | "deep"
  | "marks"
  | "oily"
  | "dry"
  | "sensitive"
  | "redness"
  | "texture";

export type SkinEstimate = {
  skinType: SkinType;
  sensitive: boolean;
  oiliness: number;
  dryness: number;
  concerns: { key: Concern; label: string; level: "low" | "moderate" | "high"; source: string }[];
  issueKeys: IssueGuideKey[];
  needsDermatologist: boolean;
  dermatologistReason: string | null;
};

export type IssueGuide = {
  key: IssueGuideKey;
  category: "Common Blemish Pattern" | "Skin Issue";
  title: string;
  summary: string; // "What we noticed"
  causes: string[]; // "Common reasons"
  solutions: string[]; // "What can help"
  ingredients: string[];
  concernFilter: "acne" | "oily" | "dry" | "sensitive" | "pigmentation" | "sun";
  seeDoctor?: string;
};

export const ISSUE_GUIDES: Record<IssueGuideKey, IssueGuide> = {
  clogged: {
    key: "clogged",
    category: "Common Blemish Pattern",
    title: "Blackheads & Whiteheads (Clogged Pores)",
    summary: "Small white closed bumps (whiteheads) or darkened open pores (blackheads), commonly across the nose, forehead, or chin.",
    causes: [
      "Excess natural oil (sebum) mixing with dead skin cells inside pores",
      "Heavy, pore-clogging creams or sunscreen/makeup not removed gently at night",
      "Humid weather, sweat, or harsh scrubs irritating pore linings",
    ],
    solutions: [
      "Wash gently twice daily with a low-pH cleanser (no gritty scrubs)",
      "Introduce salicylic acid (BHA) slowly a few nights a week to keep pores clear",
      "Use a lightweight, non-comedogenic moisturizer and daily sunscreen; patch test new products",
    ],
    ingredients: ["Gentle cleanser", "Salicylic acid (BHA)", "Niacinamide", "Non-comedogenic moisturizer", "Sunscreen"],
    concernFilter: "acne",
  },
  bumps: {
    key: "bumps",
    category: "Common Blemish Pattern",
    title: "Inflamed Pimples (Red or Pus-Filled Spots)",
    summary: "Red, raised or white-centred tender spots that appear when clogged pores become inflamed.",
    causes: [
      "Clogged pores combined with skin bacteria and natural immune inflammation",
      "Picking or squeezing spots, which pushes irritation deeper",
      "Stress, friction from masks/pillowcases, or wrong/overly harsh products",
    ],
    solutions: [
      "Avoid picking or popping — cover active spots with a plain hydrocolloid patch",
      "Use gentle ingredient types such as salicylic acid, benzoyl peroxide (spot/wash), azelaic acid, or niacinamide — one at a time",
      "Protect your barrier with a non-comedogenic moisturizer and daily sunscreen; patch test first",
    ],
    ingredients: ["Gentle cleanser", "Salicylic acid", "Benzoyl peroxide", "Niacinamide", "Azelaic acid", "Non-comedogenic moisturizer", "Sunscreen"],
    concernFilter: "acne",
  },
  hormonal: {
    key: "hormonal",
    category: "Common Blemish Pattern",
    title: "Hormonal-Pattern Breakouts",
    summary: "Recurring breakouts that tend to flare cyclically (such as before periods) and often cluster along the chin, jawline, or lower cheeks.",
    causes: [
      "Normal hormonal shifts that temporarily boost oil gland activity",
      "Stress and disrupted sleep increasing oiliness and skin sensitivity",
      "Layering too many drying spot treatments at once, weakening the skin barrier",
    ],
    solutions: [
      "Keep a steady, gentle routine all month rather than over-stripping during flares",
      "Calming actives like azelaic acid, niacinamide, or gentle salicylic acid can help support clearer pores",
      "Pair with a non-comedogenic moisturizer and daily sunscreen; talk to a dermatologist if cyclical flares are painful or persistent",
    ],
    ingredients: ["Gentle cleanser", "Azelaic acid", "Niacinamide", "Salicylic acid", "Non-comedogenic moisturizer", "Sunscreen"],
    concernFilter: "acne",
    seeDoctor: "If cyclical or jawline breakouts are painful, deep, or leaving marks, a dermatologist can discuss safe targeted options.",
  },
  deep: {
    key: "deep",
    category: "Common Blemish Pattern",
    title: "Deep, Painful or Persistent Breakouts",
    summary: "Larger, tender bumps deeper under the skin, widespread clusters, or breakouts lasting months that risk leaving scars.",
    causes: [
      "Deeper pore inflammation, hormonal shifts, and genetics",
      "Stress or barrier irritation from harsh bleaching/unregulated creams or scrubs",
      "Squeezing deep spots, which can worsen inflammation and scarring",
    ],
    solutions: [
      "Stick to a minimal, fragrance-free gentle cleanser, non-comedogenic moisturizer, and daily sunscreen",
      "Use a cool clean compress for comfort and never squeeze deep bumps",
      "Book a visit with a qualified dermatologist for proper evaluation and safe care",
    ],
    ingredients: ["Gentle cleanser", "Azelaic acid", "Niacinamide", "Ceramides", "Sunscreen"],
    concernFilter: "sensitive",
    seeDoctor: "Painful, deep, widespread, persistent, or scarring acne should be evaluated by a dermatologist rather than treated with over-the-counter products alone.",
  },
  marks: {
    key: "marks",
    category: "Skin Issue",
    title: "Uneven Tone & Dark Post-Blemish Marks",
    summary: "Flat brown, pink, or uneven-toned spots left behind after blemishes heal or after sun exposure.",
    causes: [
      "Sun exposure stimulating extra pigment on healing skin",
      "Post-blemish inflammation (especially if spots were picked)",
      "Skipping daily broad-spectrum sunscreen",
    ],
    solutions: [
      "Make daily broad-spectrum sunscreen your top habit to stop marks from darkening",
      "Use gentle brightening ingredient types like vitamin C (morning), niacinamide, or azelaic acid consistently",
      "Avoid unregulated whitening or bleaching creams; patch test every new product",
    ],
    ingredients: ["Sunscreen", "Vitamin C", "Niacinamide", "Azelaic acid", "Hyaluronic acid"],
    concernFilter: "pigmentation",
  },
  oily: {
    key: "oily",
    category: "Skin Issue",
    title: "Excess Oiliness & Shine",
    summary: "Noticeable shine across the forehead, nose, or cheeks, often paired with more visible pores.",
    causes: [
      "Naturally active oil glands and warm or humid weather",
      "Dehydration or harsh cleansers stripping skin so it feels tight yet shiny",
      "Heavy occlusive creams not suited to oily skin",
    ],
    solutions: [
      "Cleanse gently morning and night with a balanced gel cleanser",
      "Use niacinamide to help balance shine and a lightweight non-comedogenic gel moisturizer",
      "Wear a lightweight, non-greasy daily sunscreen and blot midday instead of over-washing",
    ],
    ingredients: ["Gentle cleanser", "Niacinamide", "Salicylic acid", "Non-comedogenic moisturizer", "Sunscreen"],
    concernFilter: "oily",
  },
  dry: {
    key: "dry",
    category: "Skin Issue",
    title: "Dryness & Dehydration",
    summary: "Skin that feels tight after washing, looks slightly dull, or shows dry/flaky patches.",
    causes: [
      "Dehydration and low skin-barrier lipids",
      "Hot water, dry air, or strong foaming cleansers",
      "Over-exfoliating or layering strong actives too quickly",
    ],
    solutions: [
      "Switch to a creamy gentle cleanser and lukewarm water",
      "Apply hyaluronic acid or glycerin serum onto slightly damp skin, then seal with a ceramide moisturizer",
      "Wear hydrating daily sunscreen and patch test new products",
    ],
    ingredients: ["Gentle cleanser", "Hyaluronic acid", "Ceramides", "Glycerin", "Sunscreen"],
    concernFilter: "dry",
  },
  sensitive: {
    key: "sensitive",
    category: "Skin Issue",
    title: "Sensitivity & Easily Irritated Skin",
    summary: "Skin that stings, flushes, or reacts quickly to new skincare or weather shifts.",
    causes: [
      "A stressed skin barrier letting irritants in easily",
      "Added fragrance, essential oils, harsh scrubs, or introducing multiple actives at once",
      "Wrong products for your skin type",
    ],
    solutions: [
      "Keep your routine short and fragrance-free: gentle cleanser, soothing barrier moisturizer, daily sunscreen",
      "Patch test every new product behind your ear or inner arm before full-face use",
      "Look for soothing ingredients like niacinamide (low strength), centella, panthenol, and ceramides",
    ],
    ingredients: ["Gentle cleanser", "Centella", "Panthenol", "Ceramides", "Sunscreen"],
    concernFilter: "sensitive",
  },
  redness: {
    key: "redness",
    category: "Skin Issue",
    title: "Visible Redness",
    summary: "Elevated pinkness or uneven redness noticed across the cheeks, nose, or around blemishes.",
    causes: [
      "Barrier irritation, sun/heat exposure, or wind",
      "Inflamed blemishes, fragrance, or over-exfoliation",
      "Natural sensitivity in thinner cheek skin",
    ],
    solutions: [
      "Avoid hot water, physical scrubs, and strong fragrances",
      "Support calm skin with azelaic acid, niacinamide, centella, and hyaluronic acid",
      "Apply gentle broad-spectrum sunscreen every morning",
    ],
    ingredients: ["Azelaic acid", "Niacinamide", "Centella", "Hyaluronic acid", "Sunscreen"],
    concernFilter: "sensitive",
    seeDoctor: "If redness burns, stings, or persists long-term, consult a dermatologist.",
  },
  texture: {
    key: "texture",
    category: "Skin Issue",
    title: "Uneven Surface Texture",
    summary: "Mild roughness or tiny bumps where light reflects unevenly across the skin surface.",
    causes: [
      "Dehydration and buildup of dry surface skin cells",
      "Mild pore congestion or inconsistent sun protection",
      "Wrong products or skipping moisturizer",
    ],
    solutions: [
      "Prioritize hydration first (hyaluronic acid + non-comedogenic moisturizer)",
      "Once skin feels calm, gentle exfoliating ingredients (like salicylic acid or mild AHA) a couple nights a week can smooth texture",
      "Wear daily sunscreen and patch test new actives",
    ],
    ingredients: ["Hyaluronic acid", "Niacinamide", "Salicylic acid", "Sunscreen"],
    concernFilter: "dry",
  },
};

/** Combines photo metrics (when present) and questionnaire answers into a structured skin estimate. */
export function estimateSkin(
  q: QuizAnswers,
  photo: { oiliness: number; redness: number; unevenness: number; texture: number; blemishCount?: number; blemishZones?: Record<string, number> } | null
): SkinEstimate {
  const hasQuizOil = Boolean(q.afterWash || q.midday || q.pores);
  const qOil =
    { tight: 0, comfortable: 30, tzone: 60, allover: 90 }[q.afterWash ?? "comfortable"] * 0.5 +
    { flaky: 0, fine: 30, tzone: 60, allover: 90 }[q.midday ?? "fine"] * 0.35 +
    { small: 10, nose: 50, large: 85 }[q.pores ?? "nose"] * 0.15;
  const qDry =
    { tight: 90, comfortable: 25, tzone: 20, allover: 5 }[q.afterWash ?? "comfortable"] * 0.6 +
    { flaky: 90, fine: 25, tzone: 15, allover: 5 }[q.midday ?? "fine"] * 0.4;

  const oiliness = Math.round(photo ? (hasQuizOil ? qOil * 0.65 + photo.oiliness * 0.35 : photo.oiliness) : qOil);
  const dryness = Math.round(photo ? (hasQuizOil ? qDry * 0.85 + photo.texture * 0.15 : Math.max(25, Math.min(75, 100 - photo.oiliness * 0.65))) : qDry);
  const combo = q.afterWash === "tzone" || q.midday === "tzone";

  let skinType: SkinType;
  if (combo && oiliness >= 35 && oiliness < 80) skinType = "combination";
  else if (oiliness >= 62) skinType = "oily";
  else if (dryness >= 58) skinType = "dry";
  else skinType = "normal";

  const sensitive = q.reactions === "often" || (q.reactions === "sometimes" && (photo?.redness ?? 0) > 60);
  const blemishCount = photo?.blemishCount ?? 0;

  const concerns: SkinEstimate["concerns"] = [];
  const lvl = (v: number): "low" | "moderate" | "high" => (v >= 66 ? "high" : v >= 40 ? "moderate" : "low");

  const hasBreakouts =
    (q.breakouts && q.breakouts !== "rarely") ||
    q.blemishPain === "painful" ||
    q.blemishPus === "pus" ||
    q.blemishPus === "clogged" ||
    q.blemishCycle === "yes" ||
    blemishCount >= 2;

  if (hasBreakouts) {
    const level: "low" | "moderate" | "high" =
      q.breakouts === "often" || q.blemishPain === "painful" || blemishCount >= 7 ? "high" : blemishCount >= 3 || q.breakouts === "sometimes" || q.blemishPus === "pus" ? "moderate" : "low";
    concerns.push({
      key: "acne",
      label: "Possible blemishes / breakouts",
      level,
      source: blemishCount > 0 && (q.breakouts || q.blemishPus || q.blemishPain) ? "Photo estimate + answers" : blemishCount > 0 ? "Photo estimate" : "Answers",
    });
  }
  if (oiliness >= 45) concerns.push({ key: "oily", label: "Excess oil / shine", level: lvl(oiliness), source: photo ? "Photo shine + answers" : "Answers" });
  if (dryness >= 45) concerns.push({ key: "dry", label: "Dryness", level: lvl(dryness), source: hasQuizOil ? "Answers" : "Photo estimate" });
  if (sensitive) concerns.push({ key: "sensitive", label: "Sensitivity", level: q.reactions === "often" ? "high" : "moderate", source: "Answers" });
  if (photo && photo.redness >= 48) concerns.push({ key: "redness", label: "Visible redness", level: lvl(photo.redness), source: "Photo estimate" });
  if (q.spots === "yes" || q.breakoutType === "marks" || (photo && photo.unevenness >= 50)) {
    concerns.push({
      key: "pigmentation",
      label: "Uneven tone / dark spots",
      level: photo ? lvl(Math.max(photo.unevenness, q.spots === "yes" ? 50 : 0)) : "moderate",
      source: q.spots === "yes" ? (photo ? "Answers + photo" : "Answers") : "Photo estimate",
    });
  }
  if (photo && photo.texture >= 58) concerns.push({ key: "texture", label: "Visible texture", level: lvl(photo.texture), source: "Photo estimate" });

  const issues = new Set<IssueGuideKey>();
  if (q.blemishPain === "painful" || q.breakoutType === "deep" || q.blemishDuration === "months") issues.add("deep");
  if (q.blemishCycle === "yes" || ((photo?.blemishZones?.chin ?? 0) >= 2 && hasBreakouts)) issues.add("hormonal");
  if (q.blemishPus === "pus" || q.breakoutType === "bumps") issues.add("bumps");
  if (q.blemishPus === "clogged" || q.breakoutType === "clogged") issues.add("clogged");
  if (hasBreakouts && !issues.size) issues.add(oiliness >= 55 ? "clogged" : "bumps");

  for (const c of concerns) {
    if (c.key === "pigmentation") issues.add("marks");
    else if (c.key === "oily" || c.key === "dry" || c.key === "sensitive" || c.key === "redness" || c.key === "texture") issues.add(c.key);
  }
  if (!issues.size) issues.add(skinType === "dry" ? "dry" : skinType === "oily" ? "oily" : "marks");

  // Clear dermatologist flag for painful, deep, widespread, scarring, or persistent problems
  const dermReasons: string[] = [];
  if (q.blemishPain === "painful" || q.breakoutType === "deep") dermReasons.push("painful or deep under-skin breakouts");
  if (q.blemishDuration === "months") dermReasons.push("persistent or scarring breakouts lasting months");
  if (blemishCount >= 8) dermReasons.push("widespread possible blemish areas across multiple zones");

  const needsDermatologist = dermReasons.length > 0;
  const dermatologistReason = needsDermatologist
    ? `Because your scan or answers mention ${dermReasons.join(" and ")}, we strongly recommend seeing a qualified dermatologist for personalized medical care rather than relying on over-the-counter routines alone.`
    : null;

  return { skinType, sensitive, oiliness, dryness, concerns, issueKeys: [...issues], needsDermatologist, dermatologistReason };
}
