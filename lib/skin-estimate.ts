import type { Concern, SkinType } from "./beauty-data";

export type QuizAnswers = {
  afterWash?: "tight" | "comfortable" | "tzone" | "allover";
  midday?: "flaky" | "fine" | "tzone" | "allover";
  breakouts?: "rarely" | "sometimes" | "often";
  breakoutType?: "none" | "clogged" | "bumps" | "deep" | "marks";
  reactions?: "never" | "sometimes" | "often";
  spots?: "no" | "yes";
  pores?: "small" | "nose" | "large";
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

export type SkinEstimate = {
  skinType: SkinType;
  sensitive: boolean;
  oiliness: number;
  dryness: number;
  concerns: { key: Concern; label: string; level: "low" | "moderate" | "high"; source: string }[];
  issueKeys: IssueGuideKey[];
};

export type IssueGuideKey = "clogged" | "bumps" | "deep" | "marks" | "oily" | "dry" | "sensitive" | "redness" | "texture";

export type IssueGuide = {
  key: IssueGuideKey;
  category: "Acne & Breakout Pattern" | "Skin Issue";
  title: string;
  summary: string;
  causes: string[];
  solutions: string[];
  ingredients: string[];
  concernFilter: "acne" | "oily" | "dry" | "sensitive" | "pigmentation" | "sun";
  seeDoctor?: string;
};

export const ISSUE_GUIDES: Record<IssueGuideKey, IssueGuide> = {
  clogged: {
    key: "clogged",
    category: "Acne & Breakout Pattern",
    title: "Comedonal Breakouts (Blackheads & Whiteheads)",
    summary: "Small white bumps or dark open pores usually around the nose, forehead or chin.",
    causes: ["Excess sebum mixing with dead skin cells inside pores", "Heavy or pore-clogging creams and unremoved sunscreen", "Skipping gentle evening cleansing"],
    solutions: ["Double-cleanse gently at night if wearing SPF or makeup", "Use a BHA (salicylic acid) 2–3 nights a week", "Choose lightweight, non-comedogenic gel moisturisers"],
    ingredients: ["Salicylic acid (BHA)", "Niacinamide", "Zinc PCA"],
    concernFilter: "acne",
  },
  bumps: {
    key: "bumps",
    category: "Acne & Breakout Pattern",
    title: "Inflammatory Surface Breakouts (Red Pimples)",
    summary: "Tender red bumps or white-centred pimples caused by pore inflammation.",
    causes: ["Clogged pores combined with skin bacteria and inflammation", "Over-scrubbing or harsh foaming cleansers irritating the barrier", "Picking blemishes or dirty pillowcases/phone screens"],
    solutions: ["Do not pick or squeeze — use hydrocolloid pimple patches instead", "Introduce one calming active (azelaic acid or niacinamide) slowly", "Keep routine short: gentle cleanser, light moisturiser, daily SPF"],
    ingredients: ["Azelaic acid", "Salicylic acid", "Niacinamide", "Benzoyl peroxide (spot use)"],
    concernFilter: "acne",
  },
  deep: {
    key: "deep",
    category: "Acne & Breakout Pattern",
    title: "Deep or Tender Under-Skin Bumps",
    summary: "Larger, painful bumps deeper under the skin that take longer to settle.",
    causes: ["Deep follicular inflammation and hormonal fluctuations", "Genetic sensitivity and strong stress/sleep shifts", "Over-layering drying acne acids that damage the barrier"],
    solutions: ["Use a cool compress and gentle fragrance-free skincare only", "Never squeeze deep bumps — this increases scarring risk", "Pair soothing barrier care with daily broad-spectrum sunscreen"],
    ingredients: ["Azelaic acid", "Centella asiatica", "Panthenol", "Ceramides"],
    concernFilter: "sensitive",
    seeDoctor: "Deep, painful or cystic breakouts respond best to a dermatologist's evaluation rather than over-the-counter products alone.",
  },
  marks: {
    key: "marks",
    category: "Skin Issue",
    title: "Post-Acne Marks & Dark Spots (Hyperpigmentation)",
    summary: "Flat brown or red marks left behind after a breakout or sun exposure.",
    causes: ["Extra melanin triggered by inflammation after pimples heal", "UV exposure darkening existing spots", "Picking or popping active breakouts"],
    solutions: ["Wear broad-spectrum SPF 30+ every morning (reapply outdoors)", "Use gentle brightening actives consistently for 6–12 weeks", "Let blemishes heal untouched to prevent new marks"],
    ingredients: ["Niacinamide", "Vitamin C", "Azelaic acid", "Alpha-arbutin", "Tranexamic acid"],
    concernFilter: "pigmentation",
  },
  oily: {
    key: "oily",
    category: "Skin Issue",
    title: "Excess Shine & Visible Pores",
    summary: "Midday shine on the forehead, nose and chin with more noticeable pores.",
    causes: ["Naturally active oil glands plus warm/humid weather", "Dehydrated skin overproducing oil after harsh cleansers", "Skipping lightweight hydration"],
    solutions: ["Switch to a gentle low-pH gel cleanser (max twice daily)", "Blot oil gently with tissue instead of re-washing", "Use niacinamide serum + oil-free gel moisturiser"],
    ingredients: ["Niacinamide", "Salicylic acid", "Zinc PCA", "Kaolin clay"],
    concernFilter: "oily",
  },
  dry: {
    key: "dry",
    category: "Skin Issue",
    title: "Dryness & Tightness",
    summary: "Tightness after cleansing, rough patches or dull-looking surface skin.",
    causes: ["Lack of skin lipids and moisture-binding humectants", "Hot water, dry air-conditioned/winter air, or foaming sulfates", "Over-exfoliation"],
    solutions: ["Apply hydrating serum and cream onto slightly damp skin", "Cleanse with lukewarm water and creamy non-foaming washes", "Seal moisture with ceramides or squalane at night"],
    ingredients: ["Hyaluronic acid", "Glycerin", "Ceramides", "Squalane", "Panthenol"],
    concernFilter: "dry",
  },
  sensitive: {
    key: "sensitive",
    category: "Skin Issue",
    title: "Sensitivity & Reactivity",
    summary: "Stinging, itching or flushing when trying new products or weather changes.",
    causes: ["Weakened skin barrier letting irritants penetrate easily", "Added fragrance, essential oils, denatured alcohol or strong acids", "Introducing too many active products at once"],
    solutions: ["Pause exfoliants/retinoids and use a fragrance-free barrier routine", "Patch test every new product behind your ear for 48 hours", "Prefer mineral sunscreen (zinc oxide / titanium dioxide)"],
    ingredients: ["Centella asiatica", "Colloidal oat", "Panthenol", "Allantoin", "Ceramides"],
    concernFilter: "sensitive",
  },
  redness: {
    key: "redness",
    category: "Skin Issue",
    title: "Visible Cheek / Surface Redness",
    summary: "Flushing or uneven pinkness across cheeks, nose or irritated spots.",
    causes: ["Barrier irritation, sun/heat exposure or harsh scrubs", "Sensitising fragrance or high-percentage acids", "Underlying vascular sensitivity"],
    solutions: ["Keep water cool-to-lukewarm and skip physical scrubs", "Soothe with centella, azelaic acid or panthenol", "Protect daily with gentle mineral SPF"],
    ingredients: ["Azelaic acid", "Centella asiatica", "Niacinamide", "Panthenol"],
    concernFilter: "sensitive",
    seeDoctor: "If redness is persistent, burns, or comes with broken capillaries/flushing, consult a dermatologist.",
  },
  texture: {
    key: "texture",
    category: "Skin Issue",
    title: "Uneven Surface Texture",
    summary: "Roughness or tiny bumps where light reflects unevenly across cheeks or forehead.",
    causes: ["Buildup of dry surface skin cells or mild pore congestion", "Dehydration making fine surface lines look more pronounced", "Inconsistent sun protection"],
    solutions: ["Hydrate well first before adding any exfoliant", "Use a gentle AHA (lactic or mandelic acid) 1–2 nights a week", "Wear sunscreen every morning to keep texture smooth"],
    ingredients: ["Lactic acid", "Glycolic acid", "Niacinamide", "Hyaluronic acid"],
    concernFilter: "dry",
  },
};

/** Combines the questionnaire (main signal) with the photo shine measurement (secondary). */
export function estimateSkin(q: QuizAnswers, photo: { oiliness: number; redness: number; unevenness: number; texture: number } | null): SkinEstimate {
  const qOil = { tight: 0, comfortable: 30, tzone: 60, allover: 90 }[q.afterWash ?? "comfortable"] * 0.5 +
    { flaky: 0, fine: 30, tzone: 60, allover: 90 }[q.midday ?? "fine"] * 0.35 +
    { small: 10, nose: 50, large: 85 }[q.pores ?? "nose"] * 0.15;
  const qDry = { tight: 90, comfortable: 25, tzone: 20, allover: 5 }[q.afterWash ?? "comfortable"] * 0.6 +
    { flaky: 90, fine: 25, tzone: 15, allover: 5 }[q.midday ?? "fine"] * 0.4;

  const oiliness = Math.round(photo ? qOil * 0.65 + photo.oiliness * 0.35 : qOil);
  const dryness = Math.round(photo ? qDry * 0.85 + photo.texture * 0.15 : qDry);
  const combo = q.afterWash === "tzone" || q.midday === "tzone";

  let skinType: SkinType;
  if (combo && oiliness >= 35 && oiliness < 80) skinType = "combination";
  else if (oiliness >= 62) skinType = "oily";
  else if (dryness >= 58) skinType = "dry";
  else skinType = "normal";

  const sensitive = q.reactions === "often" || (q.reactions === "sometimes" && (photo?.redness ?? 0) > 60);
  const concerns: SkinEstimate["concerns"] = [];
  const lvl = (v: number): "low" | "moderate" | "high" => (v >= 66 ? "high" : v >= 40 ? "moderate" : "low");

  if (q.breakouts && q.breakouts !== "rarely") concerns.push({ key: "acne", label: "Breakouts", level: q.breakouts === "often" ? "high" : "moderate", source: "Questionnaire" });
  if (oiliness >= 45) concerns.push({ key: "oily", label: "Excess oil / shine", level: lvl(oiliness), source: photo ? "Photo shine + questionnaire" : "Questionnaire" });
  if (dryness >= 45) concerns.push({ key: "dry", label: "Dryness", level: lvl(dryness), source: "Questionnaire" });
  if (sensitive) concerns.push({ key: "sensitive", label: "Sensitivity", level: q.reactions === "often" ? "high" : "moderate", source: "Questionnaire" });
  if (photo && photo.redness >= 50) concerns.push({ key: "redness", label: "Visible redness", level: lvl(photo.redness), source: "Photo" });
  if (q.spots === "yes" || q.breakoutType === "marks" || (photo && photo.unevenness >= 55)) concerns.push({ key: "pigmentation", label: "Uneven tone / dark spots", level: photo ? lvl(Math.max(photo.unevenness, q.spots === "yes" ? 50 : 0)) : "moderate", source: q.spots === "yes" ? (photo ? "Questionnaire + photo" : "Questionnaire") : "Photo" });
  if (photo && photo.texture >= 60) concerns.push({ key: "texture", label: "Visible texture", level: lvl(photo.texture), source: "Photo (low confidence)" });

  const issues = new Set<IssueGuideKey>();
  if (q.breakoutType && q.breakoutType !== "none") issues.add(q.breakoutType);
  else if (q.breakouts && q.breakouts !== "rarely") issues.add(oiliness >= 55 ? "clogged" : "bumps");
  for (const c of concerns) {
    if (c.key === "pigmentation") issues.add("marks");
    else if (c.key === "oily" || c.key === "dry" || c.key === "sensitive" || c.key === "redness" || c.key === "texture") issues.add(c.key);
  }
  if (!issues.size) issues.add(skinType === "dry" ? "dry" : skinType === "oily" ? "oily" : "marks");

  return { skinType, sensitive, oiliness, dryness, concerns, issueKeys: [...issues] };
}
