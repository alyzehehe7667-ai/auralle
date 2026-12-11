"use client";
// In-browser face analysis with MediaPipe Face Landmarker.
// Photos never leave the device here — only the numeric results are returned.

import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { rgbToHex, rgbToLab, ita, itaCategory, undertoneFromLab, type Lab, type Undertone } from "./color";
import type { FaceShape } from "./beauty-data";

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let imageLandmarker: Promise<FaceLandmarker> | null = null;
let videoLandmarker: Promise<FaceLandmarker> | null = null;

async function create(mode: "IMAGE" | "VIDEO") {
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const fileset = await FilesetResolver.forVisionTasks("/mediapipe");
  const opts = (delegate: "GPU" | "CPU") => ({
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: mode,
    numFaces: 1,
    outputFaceBlendshapes: false,
  });
  try {
    return await FaceLandmarker.createFromOptions(fileset, opts("GPU"));
  } catch {
    return await FaceLandmarker.createFromOptions(fileset, opts("CPU"));
  }
}

export function getLandmarker(mode: "IMAGE" | "VIDEO") {
  if (mode === "IMAGE") {
    imageLandmarker ??= create("IMAGE").catch((e) => {
      imageLandmarker = null;
      throw e;
    });
    return imageLandmarker;
  }
  videoLandmarker ??= create("VIDEO").catch((e) => {
    videoLandmarker = null;
    throw e;
  });
  return videoLandmarker;
}

// ---- Landmark index groups (MediaPipe 468-point mesh) ----
export const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
export const LIPS_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
export const LIPS_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
export const LEFT_EYE_CONTOUR = [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7];
export const RIGHT_EYE_CONTOUR = [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249];
export const LEFT_UPPER_LASH = [133, 173, 157, 158, 159, 160, 161, 246, 33];
export const RIGHT_UPPER_LASH = [362, 398, 384, 385, 386, 387, 388, 466, 263];
export const LEFT_EYELID = [33, 246, 161, 160, 159, 158, 157, 173, 133, 243, 190, 56, 28, 27, 29, 30, 247];
export const RIGHT_EYELID = [263, 466, 388, 387, 386, 385, 384, 398, 362, 463, 414, 286, 258, 257, 259, 260, 467];
export const LEFT_UNDER_EYE = [133, 155, 154, 153, 145, 144, 163, 7, 33, 111, 117, 118, 119, 120, 121, 128];
export const RIGHT_UNDER_EYE = [362, 382, 381, 380, 374, 373, 390, 249, 263, 340, 346, 347, 348, 349, 350, 357];
export const LEFT_BROW = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
export const RIGHT_BROW = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];
export const LEFT_NOSTRIL = [240, 99, 238, 241, 125, 242, 141, 97, 98];
export const RIGHT_NOSTRIL = [460, 328, 458, 461, 354, 462, 370, 326, 327];
export const LEFT_CHEEK = 205; // image-left cheek centre
export const RIGHT_CHEEK = 425;

export type Zone = "forehead" | "nose" | "leftCheek" | "rightCheek" | "chin";
const ZONE_POINTS: Record<Zone, number[]> = {
  forehead: [151, 108, 337],
  nose: [5, 195, 4],
  leftCheek: [205, 50, 187],
  rightCheek: [425, 280, 411],
  chin: [199, 175, 200],
};

export type ZoneStats = { L: number; a: number; b: number; shine: number; sd: number; n: number };

export type QualityCheck = {
  ok: boolean;
  brightness: number;
  issues: string[];
};

export type BlemishZone = "forehead" | "cheeks" | "chin" | "nose";
export type BlemishSpot = { x: number; y: number; r: number; zone: BlemishZone; strength: number };
export type BlemishSummary = {
  count: number;
  spots: BlemishSpot[];
  zones: Record<BlemishZone, number>;
};

export type FaceMetrics = {
  landmarks: NormalizedLandmark[];
  zones: Record<Zone, ZoneStats>;
  tone: { hex: string; lab: Lab; ita: number; category: string; undertone: Undertone };
  oiliness: number; // 0–100 (photo shine)
  redness: number; // 0–100
  unevenness: number; // 0–100
  texture: number; // 0–100 (weak signal)
  blemishes: BlemishSummary;
  faceShape: FaceShape;
  quality: QualityCheck;
};

const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const dist = (p: NormalizedLandmark, q: NormalizedLandmark, w: number, h: number) =>
  Math.hypot((p.x - q.x) * w, (p.y - q.y) * h);

function percentile(sorted: number[], p: number) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))];
}

/** Detects a face and measures skin metrics from a still image (canvas). */
export async function analyzeImage(canvas: HTMLCanvasElement): Promise<FaceMetrics> {
  const landmarker = await getLandmarker("IMAGE");
  const result = landmarker.detect(canvas);
  const lm = result.faceLandmarks?.[0];
  if (!lm) throw new NoFaceError();

  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, w, h).data;
  const faceW = dist(lm[234], lm[454], w, h);
  const r = Math.max(4, Math.round(faceW * 0.055));

  const allSkinL: number[] = [];
  const allRgb: [number, number, number, number][] = []; // r,g,b,L
  const zones = {} as Record<Zone, ZoneStats>;

  for (const [zone, idxs] of Object.entries(ZONE_POINTS) as [Zone, number[]][]) {
    const px: { L: number; a: number; b: number; rgb: [number, number, number] }[] = [];
    for (const i of idxs) {
      const cx = Math.round(lm[i].x * w);
      const cy = Math.round(lm[i].y * h);
      for (let dy = -r; dy <= r; dy += 2) {
        for (let dx = -r; dx <= r; dx += 2) {
          if (dx * dx + dy * dy > r * r) continue;
          const x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const o = (y * w + x) * 4;
          const R = img[o], G = img[o + 1], B = img[o + 2];
          const lab = rgbToLab(R, G, B);
          if (lab.L < 8) continue; // deep shadow / hair
          px.push({ ...lab, rgb: [R, G, B] });
        }
      }
    }
    const Ls = px.map((p) => p.L).sort((x, y) => x - y);
    const medL = percentile(Ls, 0.5);
    const chroma = px.map((p) => Math.hypot(p.a, p.b)).sort((x, y) => x - y);
    const medC = percentile(chroma, 0.5);
    // specular highlights: much brighter and less saturated than the zone's median skin
    const shine = px.length ? px.filter((p) => p.L > medL + 12 && Math.hypot(p.a, p.b) < medC * 0.75).length / px.length : 0;
    // "body" pixels between the 20th–80th luminance percentile
    const lo = percentile(Ls, 0.2), hi = percentile(Ls, 0.8);
    const body = px.filter((p) => p.L >= lo && p.L <= hi);
    const mean = (k: "L" | "a" | "b") => body.reduce((s, p) => s + p[k], 0) / Math.max(1, body.length);
    const mL = mean("L");
    const sd = Math.sqrt(body.reduce((s, p) => s + (p.L - mL) ** 2, 0) / Math.max(1, body.length));
    zones[zone] = { L: mL, a: mean("a"), b: mean("b"), shine, sd, n: px.length };
    if (zone !== "nose") {
      body.forEach((p) => {
        allSkinL.push(p.L);
        allRgb.push([...p.rgb, p.L]);
      });
    }
  }

  // ---- Skin tone (cheeks + forehead + chin, mid-luminance pixels) ----
  const avg = [0, 0, 0];
  allRgb.forEach(([R, G, B]) => {
    avg[0] += R; avg[1] += G; avg[2] += B;
  });
  const n = Math.max(1, allRgb.length);
  const toneRgb = avg.map((v) => v / n) as [number, number, number];
  const toneLab = rgbToLab(...toneRgb);
  const itaVal = ita(toneLab);

  // ---- Metrics ----
  const tZoneShine = (zones.forehead.shine + zones.nose.shine) / 2;
  const cheekShine = (zones.leftCheek.shine + zones.rightCheek.shine) / 2;
  const oiliness = clamp(Math.round(tZoneShine * 420 + cheekShine * 180));
  const cheekA = (zones.leftCheek.a + zones.rightCheek.a) / 2;
  const redness = clamp(Math.round((cheekA - zones.forehead.a + 2) * 9 + (cheekA - 12) * 3 + 25));
  const cheekSd = (zones.leftCheek.sd + zones.rightCheek.sd) / 2;
  const unevenness = clamp(Math.round((cheekSd - 2) * 14));
  const texture = clamp(Math.round(laplacianTexture(img, w, h, lm[LEFT_CHEEK], lm[RIGHT_CHEEK], r) * 3));

  const blemishes = detectBlemishes(img, w, h, lm, zones, faceW);

  return {
    landmarks: lm,
    zones,
    tone: { hex: rgbToHex(...toneRgb), lab: toneLab, ita: itaVal, category: itaCategory(itaVal), undertone: undertoneFromLab(toneLab) },
    oiliness,
    redness,
    unevenness,
    texture,
    blemishes,
    faceShape: classifyFaceShape(lm, w, h),
    quality: checkQuality(img, w, h, lm, zones, faceW),
  };
}

/**
 * In-browser visual estimator for possible localized red or contrast-raised spots.
 * Photo never leaves the browser. Estimate only — never a medical diagnosis.
 */
function detectBlemishes(
  img: Uint8ClampedArray,
  w: number,
  h: number,
  lm: NormalizedLandmark[],
  zones: Record<Zone, ZoneStats>,
  faceW: number
): BlemishSummary {
  const step = Math.max(3, Math.round(faceW * 0.015));
  const minDist = Math.max(8, faceW * 0.055);
  const candidates: BlemishSpot[] = [];

  const patches: { zone: BlemishZone; stats: ZoneStats; idxs: number[]; radius: number }[] = [
    { zone: "forehead", stats: zones.forehead, idxs: [151, 108, 337, 109, 338], radius: faceW * 0.085 },
    { zone: "cheeks", stats: zones.leftCheek, idxs: [205, 50, 187, 123, 147], radius: faceW * 0.08 },
    { zone: "cheeks", stats: zones.rightCheek, idxs: [425, 280, 411, 352, 376], radius: faceW * 0.08 },
    { zone: "nose", stats: zones.nose, idxs: [195, 5, 4, 197], radius: faceW * 0.045 },
    { zone: "chin", stats: zones.chin, idxs: [199, 175, 200, 171, 396], radius: faceW * 0.075 },
  ];

  for (const patch of patches) {
    const baseA = patch.stats.a;
    const baseL = patch.stats.L;
    const rad = Math.max(6, Math.round(patch.radius));
    for (const idx of patch.idxs) {
      const p = lm[idx];
      if (!p) continue;
      const cx = Math.round(p.x * w);
      const cy = Math.round(p.y * h);
      for (let dy = -rad; dy <= rad; dy += step) {
        for (let dx = -rad; dx <= rad; dx += step) {
          if (dx * dx + dy * dy > rad * rad) continue;
          const x = cx + dx;
          const y = cy + dy;
          if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) continue;
          const o = (y * w + x) * 4;
          const lab = rgbToLab(img[o], img[o + 1], img[o + 2]);
          if (lab.L < 14 || lab.L > 94) continue;
          const dA = lab.a - baseA;
          const dL = baseL - lab.L; // darker/shadowed raised edge or post-spot redness
          const score = dA * 1.15 + Math.max(0, dL) * 0.45;
          if ((dA >= 4.4 && score >= 5.2) || (dA >= 3.0 && dL >= 6.0 && score >= 6.4)) {
            candidates.push({
              x: x / w,
              y: y / h,
              r: Math.max(0.012, Math.min(0.026, (faceW * 0.024) / w)),
              zone: patch.zone,
              strength: score,
            });
          }
        }
      }
    }
  }

  // Non-maximum suppression: keep strongest distinct spots so adjacent pixels merge into one marker
  candidates.sort((a, b) => b.strength - a.strength);
  const spots: BlemishSpot[] = [];
  for (const c of candidates) {
    const tooClose = spots.some((s) => Math.hypot((s.x - c.x) * w, (s.y - c.y) * h) < minDist);
    if (!tooClose) {
      spots.push(c);
      if (spots.length >= 16) break;
    }
  }

  const zoneCounts: Record<BlemishZone, number> = { forehead: 0, cheeks: 0, chin: 0, nose: 0 };
  for (const s of spots) zoneCounts[s.zone]++;

  return { count: spots.length, spots, zones: zoneCounts };
}

function laplacianTexture(img: Uint8ClampedArray, w: number, h: number, a: NormalizedLandmark, b: NormalizedLandmark, r: number) {
  let sum = 0, count = 0;
  for (const p of [a, b]) {
    const cx = Math.round(p.x * w), cy = Math.round(p.y * h);
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
        const g = (xx: number, yy: number) => {
          const o = (yy * w + xx) * 4;
          return 0.299 * img[o] + 0.587 * img[o + 1] + 0.114 * img[o + 2];
        };
        sum += Math.abs(4 * g(x, y) - g(x - 1, y) - g(x + 1, y) - g(x, y - 1) - g(x, y + 1));
        count++;
      }
    }
  }
  return count ? sum / count : 0;
}

function checkQuality(img: Uint8ClampedArray, w: number, h: number, lm: NormalizedLandmark[], zones: Record<Zone, ZoneStats>, faceW: number): QualityCheck {
  const issues: string[] = [];
  const brightness = (zones.forehead.L + zones.leftCheek.L + zones.rightCheek.L) / 3;
  if (brightness < 32) issues.push("The photo is quite dark — face a window or soft light.");
  if (brightness > 88) issues.push("The photo is very bright or overexposed — avoid direct flash.");
  if (Math.abs(zones.leftCheek.L - zones.rightCheek.L) > 14) issues.push("Lighting is uneven across your face — one side is in shadow.");
  if (faceW / w < 0.25) issues.push("Your face is small in the frame — move closer to the camera.");
  const noseX = lm[1].x, mid = (lm[234].x + lm[454].x) / 2;
  if (Math.abs(noseX - mid) * w > faceW * 0.12) issues.push("Your head is turned — look straight at the camera.");
  const sharp = laplacianTexture(img, w, h, lm[1], lm[151], Math.round(faceW * 0.08));
  if (sharp < 1.2) issues.push("The image looks blurry — hold still or clean the lens.");
  const warmCast = (zones.forehead.b + zones.leftCheek.b + zones.rightCheek.b) / 3;
  if (warmCast > 32) issues.push("Strong yellow/warm light detected — tone and undertone may be skewed.");
  return { ok: issues.length === 0, brightness: Math.round(brightness), issues };
}

export function classifyFaceShape(lm: NormalizedLandmark[], w: number, h: number): FaceShape {
  const L = dist(lm[10], lm[152], w, h) * 1.12; // landmark 10 sits below the hairline
  const W = dist(lm[234], lm[454], w, h);
  const J = dist(lm[172], lm[397], w, h);
  const F = dist(lm[54], lm[284], w, h);
  const ratio = L / W;
  if (ratio >= 1.5) return "Oblong";
  if (F / W < 0.8 && J / W < 0.8) return "Diamond";
  if (F > J * 1.18) return "Heart";
  if (ratio < 1.22) return J / W > 0.86 ? "Square" : "Round";
  if (J / W > 0.9) return "Square";
  return "Oval";
}

export class NoFaceError extends Error {
  constructor() {
    super("We couldn't find a face in this photo. Try a well-lit, front-facing photo with your full face visible.");
  }
}

/** Draws the mesh + analysis zones + optional soft blemish highlights over the photo. */
export function drawFaceMap(
  ctx: CanvasRenderingContext2D,
  lm: NormalizedLandmark[],
  w: number,
  h: number,
  zoneColors: Partial<Record<Zone, string>>,
  blemishes: BlemishSpot[] = []
) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (const p of lm) {
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, Math.max(0.8, w / 700), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(246,213,226,0.95)";
  ctx.lineWidth = Math.max(1.5, w / 400);
  ctx.beginPath();
  FACE_OVAL.forEach((i, k) => (k ? ctx.lineTo(lm[i].x * w, lm[i].y * h) : ctx.moveTo(lm[i].x * w, lm[i].y * h)));
  ctx.closePath();
  ctx.stroke();
  const faceW = dist(lm[234], lm[454], w, h);
  for (const [zone, idxs] of Object.entries(ZONE_POINTS) as [Zone, number[]][]) {
    const c = idxs.reduce((s, i) => ({ x: s.x + lm[i].x / idxs.length, y: s.y + lm[i].y / idxs.length }), { x: 0, y: 0 });
    ctx.beginPath();
    ctx.arc(c.x * w, c.y * h, faceW * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = zoneColors[zone] ?? "rgba(173,69,111,0.25)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.stroke();
  }
  // Draw soft, translucent highlight halos over estimated blemish spots (estimate only)
  for (const spot of blemishes) {
    const sx = spot.x * w;
    const sy = spot.y * h;
    const sr = Math.max(7, spot.r * w);
    const grad = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 1.45);
    grad.addColorStop(0, "rgba(217, 79, 112, 0.34)");
    grad.addColorStop(0.65, "rgba(217, 79, 112, 0.16)");
    grad.addColorStop(1, "rgba(217, 79, 112, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = Math.max(1.2, w / 520);
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 0.9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function zoneCenter(lm: NormalizedLandmark[], zone: Zone) {
  const idxs = ZONE_POINTS[zone];
  return idxs.reduce((s, i) => ({ x: s.x + lm[i].x / idxs.length, y: s.y + lm[i].y / idxs.length }), { x: 0, y: 0 });
}
