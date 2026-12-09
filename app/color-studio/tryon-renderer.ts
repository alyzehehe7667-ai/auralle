"use client";
import { hexToRgb } from "@/lib/color";
import {
  FACE_OVAL,
  LEFT_BROW,
  LEFT_EYE_CONTOUR,
  LEFT_EYELID,
  LEFT_NOSTRIL,
  LEFT_UNDER_EYE,
  LEFT_UPPER_LASH,
  LIPS_INNER,
  LIPS_OUTER,
  RIGHT_BROW,
  RIGHT_EYE_CONTOUR,
  RIGHT_EYELID,
  RIGHT_NOSTRIL,
  RIGHT_UNDER_EYE,
  RIGHT_UPPER_LASH,
  zoneCenter,
} from "@/lib/face-analysis";

export type LM = { x: number; y: number; z?: number }[];

export type LightingSample = {
  avgL: number; // 0..255 average face luminance
  gain: number; // 0.58..1.22 lighting adaptation multiplier
  skinRgb: [number, number, number];
};

export type MakeupState = {
  foundation: { hex: string; name: string; alpha: number; finish: "natural" | "matte" | "dewy" };
  concealer: { hex: string; name: string; alpha: number };
  contour: { hex: string; name: string; alpha: number };
  highlighter: { hex: string; name: string; alpha: number };
  blush: { hex: string; name: string; alpha: number; finish: "matte" | "shimmer" };
  eyeshadow: { hex: string; name: string; alpha: number; finish: "matte" | "shimmer" };
  eyeliner: { hex: string; name: string; alpha: number; wing: boolean };
  mascara: { alpha: number };
  brows: { hex: string; name: string; alpha: number };
  lips: { hex: string; name: string; alpha: number; finish: "matte" | "glossy"; liner: boolean; linerHex: string };
  softGlow: { enabled: boolean; alpha: number };
};

let maskCanvas: HTMLCanvasElement | null = null;
let skinBlurCanvas: HTMLCanvasElement | null = null;

function ensureCanvas(ref: "mask" | "skin", w: number, h: number) {
  if (typeof document === "undefined") return null;
  let c = ref === "mask" ? maskCanvas : skinBlurCanvas;
  if (!c) {
    c = document.createElement("canvas");
    if (ref === "mask") maskCanvas = c;
    else skinBlurCanvas = c;
  }
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const ctx = c.getContext("2d");
  if (ctx) ctx.clearRect(0, 0, w, h);
  return { canvas: c, ctx };
}

function pt(lm: LM, i: number, w: number, h: number) {
  return { x: lm[i].x * w, y: lm[i].y * h };
}

function tracePoly(ctx: CanvasRenderingContext2D, lm: LM, idxs: number[], w: number, h: number, reverse = false, inset = 0, center?: { x: number; y: number }) {
  const list = reverse ? [...idxs].reverse() : idxs;
  list.forEach((idx, k) => {
    const p = lm[idx];
    if (!p) return;
    let x = p.x * w;
    let y = p.y * h;
    if (inset > 0 && center) {
      x = x + (center.x - x) * inset;
      y = y + (center.y - y) * inset;
    }
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawFeatheredMask(
  target: CanvasRenderingContext2D,
  w: number,
  h: number,
  drawPath: (c: CanvasRenderingContext2D) => void,
  fillStyle: string,
  blurPx: number,
  composite: GlobalCompositeOperation,
  fillRule: CanvasFillRule = "nonzero"
) {
  const scratch = ensureCanvas("mask", w, h);
  if (!scratch || !scratch.ctx) return;
  const s = scratch.ctx;
  s.save();
  s.fillStyle = fillStyle;
  s.beginPath();
  drawPath(s);
  s.fill(fillRule);
  s.restore();

  target.save();
  target.globalCompositeOperation = composite;
  if (blurPx > 0) target.filter = `blur(${blurPx.toFixed(1)}px)`;
  target.drawImage(scratch.canvas, 0, 0);
  target.restore();
}

function drawSoftRadial(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  rgb: [number, number, number],
  alpha: number,
  composite: GlobalCompositeOperation
) {
  if (alpha <= 0.004 || rx <= 1 || ry <= 1) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`);
  g.addColorStop(0.45, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha * 0.55})`);
  g.addColorStop(0.78, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha * 0.18})`);
  g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
  ctx.globalCompositeOperation = composite;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function clampByte(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function adaptRgb(rgb: [number, number, number], gain: number, strength = 0.6): [number, number, number] {
  const f = 1 + (gain - 1) * strength;
  return [clampByte(rgb[0] * f), clampByte(rgb[1] * f), clampByte(rgb[2] * f)];
}

function darkenRgb(rgb: [number, number, number], factor = 0.7): [number, number, number] {
  return [clampByte(rgb[0] * factor), clampByte(rgb[1] * factor), clampByte(rgb[2] * factor)];
}

function lightenRgb(rgb: [number, number, number], mix = 0.35): [number, number, number] {
  return [
    clampByte(rgb[0] + (255 - rgb[0]) * mix),
    clampByte(rgb[1] + (255 - rgb[1]) * mix),
    clampByte(rgb[2] + (255 - rgb[2]) * mix),
  ];
}

/**
 * Samples average skin brightness and colour from cheeks & forehead in the current frame
 * so makeup colours and highlights adapt naturally to real room lighting.
 */
export function sampleFaceLighting(ctx: CanvasRenderingContext2D, lm: LM, w: number, h: number): LightingSample {
  const sampleIdxs = [151, 205, 425, 50, 280];
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  for (const idx of sampleIdxs) {
    const p = lm[idx];
    if (!p) continue;
    const x = Math.max(1, Math.min(w - 4, Math.round(p.x * w) - 1));
    const y = Math.max(1, Math.min(h - 4, Math.round(p.y * h) - 1));
    try {
      const data = ctx.getImageData(x, y, 3, 3).data;
      for (let i = 0; i < data.length; i += 4) {
        rSum += data[i];
        gSum += data[i + 1];
        bSum += data[i + 2];
        count++;
      }
    } catch {
      // ignore readback errors
    }
  }
  if (!count) return { avgL: 160, gain: 1, skinRgb: [205, 165, 140] };
  const r = rSum / count;
  const g = gSum / count;
  const b = bSum / count;
  const avgL = 0.299 * r + 0.587 * g + 0.114 * b;
  const gain = Math.max(0.58, Math.min(1.22, avgL / 160));
  return { avgL, gain, skinRgb: [Math.round(r), Math.round(g), Math.round(b)] };
}

/**
 * Renders natural, skin-texture-preserving virtual makeup onto ctx:
 * 1. Texture-preserving skin smoothing + luminance-preserving Foundation & optional Soft Glow (eyes, brows, lips, nostrils masked out)
 * 2. Soft under-eye Concealer
 * 3. Wide feathered Contour & lighting-adapted Highlighter
 * 4. Soft-light cheek Blush
 * 5. Multi-zone gradient Eyeshadow (deeper crease/outer corner, lighter center, optional shimmer/micro-sparkle)
 * 6. Smooth curved thin Eyeliner (+ optional small flick wing)
 * 7. Subtle lash-line Mascara
 * 8. Hair-like stroke Eyebrows
 * 9. Hue/saturation luminance-preserving Lipstick / Gloss (+ optional feathered Lip Liner)
 */
export function paintFullMakeup(
  ctx: CanvasRenderingContext2D,
  lm: LM,
  w: number,
  h: number,
  m: MakeupState,
  lighting: LightingSample = { avgL: 160, gain: 1, skinRgb: [205, 165, 140] }
) {
  const faceW = Math.hypot((lm[234].x - lm[454].x) * w, (lm[234].y - lm[454].y) * h);
  if (!Number.isFinite(faceW) || faceW < 24) return;

  const faceCenter = pt(lm, 4, w, h);
  const gain = lighting.gain;

  // 1. FOUNDATION + TEXTURE-PRESERVING SKIN SMOOTHING + OPTIONAL SOFT GLOW
  //    (Masks out eyes, brows, lips, nostrils and feathers inward away from hair)
  const glowAmount = m.softGlow.enabled ? m.softGlow.alpha : 0;
  if (m.foundation.alpha > 0.01 || glowAmount > 0.01) {
    const skinMaskPath = (c: CanvasRenderingContext2D) => {
      tracePoly(c, lm, FACE_OVAL, w, h, false, 0.025, faceCenter);
      tracePoly(c, lm, LEFT_EYE_CONTOUR, w, h, true);
      tracePoly(c, lm, RIGHT_EYE_CONTOUR, w, h, true);
      tracePoly(c, lm, LEFT_BROW, w, h, true);
      tracePoly(c, lm, RIGHT_BROW, w, h, true);
      tracePoly(c, lm, LIPS_OUTER, w, h, true);
      tracePoly(c, lm, LEFT_NOSTRIL, w, h, true);
      tracePoly(c, lm, RIGHT_NOSTRIL, w, h, true);
    };

    // 1a. Frequency-aware skin smoothing: blend a lightly blurred copy of the real skin
    //     over the masked skin region at low opacity so pores & fine texture remain visible.
    const smoothStrength = Math.min(0.42, m.foundation.alpha * 0.34 + glowAmount * 0.32);
    if (smoothStrength > 0.02) {
      const skinScratch = ensureCanvas("skin", w, h);
      const maskScratch = ensureCanvas("mask", w, h);
      if (skinScratch?.ctx && maskScratch?.ctx) {
        const sCtx = skinScratch.ctx;
        const mCtx = maskScratch.ctx;
        // Build feathered skin alpha mask
        mCtx.save();
        mCtx.filter = `blur(${Math.max(4, faceW * 0.032).toFixed(1)}px)`;
        mCtx.fillStyle = "#ffffff";
        mCtx.beginPath();
        skinMaskPath(mCtx);
        mCtx.fill("evenodd");
        mCtx.restore();

        // Draw softly blurred face copy, then cut with feathered skin mask
        sCtx.save();
        sCtx.filter = `blur(${Math.max(2.2, faceW * 0.018).toFixed(1)}px)`;
        sCtx.drawImage(ctx.canvas, 0, 0, w, h);
        sCtx.filter = "none";
        sCtx.globalCompositeOperation = "destination-in";
        sCtx.drawImage(maskScratch.canvas, 0, 0);
        sCtx.restore();

        ctx.save();
        ctx.globalAlpha = smoothStrength;
        ctx.drawImage(skinScratch.canvas, 0, 0);
        ctx.restore();
      }
    }

    // 1b. Luminance-preserving Foundation tone-evening (`color` + gentle `soft-light`)
    if (m.foundation.alpha > 0.01) {
      const rawRgb = hexToRgb(m.foundation.hex);
      if (rawRgb) {
        const rgb = adaptRgb(rawRgb, gain, 0.55);
        const blur = Math.max(5, faceW * 0.038);
        // 'color' blend preserves original luminance, light & shadow while gently unifying skin tone
        drawFeatheredMask(
          ctx,
          w,
          h,
          skinMaskPath,
          `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.foundation.alpha * 0.38})`,
          blur,
          "color",
          "evenodd"
        );
        // Subtle finish pass (soft-light for natural/dewy, whisper of multiply for matte)
        drawFeatheredMask(
          ctx,
          w,
          h,
          skinMaskPath,
          `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.foundation.alpha * (m.foundation.finish === "matte" ? 0.14 : 0.22)})`,
          blur,
          m.foundation.finish === "matte" ? "multiply" : "soft-light",
          "evenodd"
        );
        if (m.foundation.finish === "dewy") {
          const lc = zoneCenter(lm as never, "leftCheek");
          const rc = zoneCenter(lm as never, "rightCheek");
          drawSoftRadial(ctx, lc.x * w, lc.y * h - faceW * 0.04, faceW * 0.15, faceW * 0.1, 0, [255, 248, 242], m.foundation.alpha * 0.16 * gain, "soft-light");
          drawSoftRadial(ctx, rc.x * w, rc.y * h - faceW * 0.04, faceW * 0.15, faceW * 0.1, 0, [255, 248, 242], m.foundation.alpha * 0.16 * gain, "soft-light");
        }
      }
    }

    // 1c. Optional Soft Glow radiance (gentle brightness/glow only — zero face reshaping)
    if (glowAmount > 0.01) {
      const blur = Math.max(6, faceW * 0.042);
      drawFeatheredMask(
        ctx,
        w,
        h,
        skinMaskPath,
        `rgba(255, 244, 236, ${(glowAmount * 0.2 * Math.min(1.1, gain)).toFixed(3)})`,
        blur,
        "soft-light",
        "evenodd"
      );
      const fh = pt(lm, 151, w, h);
      drawSoftRadial(ctx, fh.x, fh.y, faceW * 0.22, faceW * 0.14, 0, [255, 248, 242], glowAmount * 0.12 * gain, "soft-light");
    }
  }

  // 2. CONCEALER (soft feathered under-eye brightening preserving skin texture)
  if (m.concealer.alpha > 0.01) {
    const rawRgb = hexToRgb(m.concealer.hex);
    if (rawRgb) {
      const rgb = adaptRgb(rawRgb, gain, 0.5);
      const blur = Math.max(4, faceW * 0.032);
      const underPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, LEFT_UNDER_EYE, w, h);
        tracePoly(c, lm, RIGHT_UNDER_EYE, w, h);
      };
      drawFeatheredMask(ctx, w, h, underPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.concealer.alpha * 0.34})`, blur, "soft-light");
      drawFeatheredMask(ctx, w, h, underPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.concealer.alpha * 0.2})`, blur, "screen");
    }
  }

  // 3. CONTOUR (very soft, wide feathered shadows under cheekbones, temples & subtle nose sides)
  if (m.contour.alpha > 0.01) {
    const rawRgb = hexToRgb(m.contour.hex);
    if (rawRgb) {
      const rgb = adaptRgb(rawRgb, gain, 0.45);
      const a = m.contour.alpha * 0.38;
      const lTop = pt(lm, 234, w, h);
      const lMid = pt(lm, 207, w, h);
      const lAngle = Math.atan2(lMid.y - lTop.y, lMid.x - lTop.x);
      drawSoftRadial(ctx, (lTop.x + lMid.x) * 0.5, (lTop.y + lMid.y) * 0.5 + faceW * 0.025, faceW * 0.21, faceW * 0.075, lAngle, rgb, a, "soft-light");
      drawSoftRadial(ctx, (lTop.x + lMid.x) * 0.5, (lTop.y + lMid.y) * 0.5 + faceW * 0.025, faceW * 0.18, faceW * 0.06, lAngle, rgb, a * 0.45, "multiply");

      const rTop = pt(lm, 454, w, h);
      const rMid = pt(lm, 427, w, h);
      const rAngle = Math.atan2(rMid.y - rTop.y, rMid.x - rTop.x);
      drawSoftRadial(ctx, (rTop.x + rMid.x) * 0.5, (rTop.y + rMid.y) * 0.5 + faceW * 0.025, faceW * 0.21, faceW * 0.075, rAngle, rgb, a, "soft-light");
      drawSoftRadial(ctx, (rTop.x + rMid.x) * 0.5, (rTop.y + rMid.y) * 0.5 + faceW * 0.025, faceW * 0.18, faceW * 0.06, rAngle, rgb, a * 0.45, "multiply");

      // Wide temple softness
      const fl = pt(lm, 103, w, h);
      const fr = pt(lm, 332, w, h);
      drawSoftRadial(ctx, fl.x, fl.y, faceW * 0.17, faceW * 0.075, -0.32, rgb, a * 0.48, "soft-light");
      drawSoftRadial(ctx, fr.x, fr.y, faceW * 0.17, faceW * 0.075, 0.32, rgb, a * 0.48, "soft-light");

      // Whisper-soft nose bridge shading
      const nl = pt(lm, 196, w, h);
      const nr = pt(lm, 419, w, h);
      drawSoftRadial(ctx, nl.x, nl.y, faceW * 0.032, faceW * 0.12, 0.07, rgb, a * 0.34, "soft-light");
      drawSoftRadial(ctx, nr.x, nr.y, faceW * 0.032, faceW * 0.12, -0.07, rgb, a * 0.34, "soft-light");
    }
  }

  // 4. HIGHLIGHTER (wide, subtle luminous glow adapted to room lighting)
  if (m.highlighter.alpha > 0.01) {
    const rawRgb = hexToRgb(m.highlighter.hex);
    if (rawRgb) {
      const rgb = adaptRgb(rawRgb, gain, 0.5);
      const a = m.highlighter.alpha * 0.38 * Math.min(1.15, gain);
      const lHigh = pt(lm, 116, w, h);
      const rHigh = pt(lm, 345, w, h);
      const lCheek = pt(lm, 50, w, h);
      const rCheek = pt(lm, 280, w, h);
      const lTilt = lHigh.x < faceCenter.x ? -0.3 : 0.3;
      const rTilt = rHigh.x < faceCenter.x ? -0.3 : 0.3;
      drawSoftRadial(ctx, (lHigh.x + lCheek.x) * 0.5, (lHigh.y + lCheek.y) * 0.5 - faceW * 0.02, faceW * 0.16, faceW * 0.062, lTilt, rgb, a, "soft-light");
      drawSoftRadial(ctx, (lHigh.x + lCheek.x) * 0.5, (lHigh.y + lCheek.y) * 0.5 - faceW * 0.02, faceW * 0.1, faceW * 0.038, lTilt, rgb, a * 0.42, "screen");
      drawSoftRadial(ctx, (rHigh.x + rCheek.x) * 0.5, (rHigh.y + rCheek.y) * 0.5 - faceW * 0.02, faceW * 0.16, faceW * 0.062, rTilt, rgb, a, "soft-light");
      drawSoftRadial(ctx, (rHigh.x + rCheek.x) * 0.5, (rHigh.y + rCheek.y) * 0.5 - faceW * 0.02, faceW * 0.1, faceW * 0.038, rTilt, rgb, a * 0.42, "screen");

      const noseBridge = pt(lm, 197, w, h);
      const noseTip = pt(lm, 4, w, h);
      drawSoftRadial(ctx, noseBridge.x, noseBridge.y, faceW * 0.024, faceW * 0.095, 0, rgb, a * 0.55, "soft-light");
      drawSoftRadial(ctx, noseTip.x, noseTip.y - faceW * 0.012, faceW * 0.034, faceW * 0.028, 0, rgb, a * 0.52, "screen");

      const bow = pt(lm, 0, w, h);
      drawSoftRadial(ctx, bow.x, bow.y - faceW * 0.012, faceW * 0.036, faceW * 0.016, 0, rgb, a * 0.4, "screen");
    }
  }

  // 5. BLUSH (wide, very soft radial gradient on cheek apples blended with soft-light)
  if (m.blush.alpha > 0.01) {
    const rawRgb = hexToRgb(m.blush.hex);
    if (rawRgb) {
      const rgb = adaptRgb(rawRgb, gain, 0.45);
      for (const zone of ["leftCheek", "rightCheek"] as const) {
        const c = zoneCenter(lm as never, zone);
        const cx = c.x * w;
        const cy = c.y * h - faceW * 0.02;
        const rx = faceW * 0.215;
        const ry = faceW * 0.15;
        const tilt = cx < faceCenter.x ? -0.24 : 0.24;
        // Primary wide soft-light wash keeps real skin glow & texture 100% intact
        drawSoftRadial(ctx, cx, cy, rx, ry, tilt, rgb, m.blush.alpha * 0.72, "soft-light");
        // Gentle color warmth at the very center apple
        drawSoftRadial(ctx, cx, cy, rx * 0.72, ry * 0.68, tilt, rgb, m.blush.alpha * 0.22, "multiply");
        if (m.blush.finish === "shimmer") {
          drawSoftRadial(ctx, cx, cy - faceW * 0.018, rx * 0.52, ry * 0.42, tilt, [255, 242, 246], m.blush.alpha * 0.22 * gain, "screen");
        }
      }
    }
  }

  // 6. EYESHADOW (multi-zone gradient: darker at crease/outer corner, lighter in center, optional shimmer/sparkle)
  if (m.eyeshadow.alpha > 0.01) {
    const rawRgb = hexToRgb(m.eyeshadow.hex);
    if (rawRgb) {
      const rgb = adaptRgb(rawRgb, gain, 0.5);
      const deepRgb = darkenRgb(rgb, 0.66);
      const lightRgb = lightenRgb(rgb, 0.42);
      const blur = Math.max(3.5, faceW * 0.024);

      const lidPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, LEFT_EYELID, w, h);
        tracePoly(c, lm, RIGHT_EYELID, w, h);
      };

      // Base soft feathered wash (soft-light + whisper of multiply — never flat solid paint)
      drawFeatheredMask(ctx, w, h, lidPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.eyeshadow.alpha * 0.55})`, blur, "soft-light");
      drawFeatheredMask(ctx, w, h, lidPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.eyeshadow.alpha * 0.28})`, blur, "multiply");

      // Deeper crease & outer corner shading
      const lOuter = pt(lm, 30, w, h);
      const rOuter = pt(lm, 260, w, h);
      drawSoftRadial(ctx, lOuter.x, lOuter.y, faceW * 0.075, faceW * 0.04, -0.22, deepRgb, m.eyeshadow.alpha * 0.42, "multiply");
      drawSoftRadial(ctx, rOuter.x, rOuter.y, faceW * 0.075, faceW * 0.04, 0.22, deepRgb, m.eyeshadow.alpha * 0.42, "multiply");

      // Lighter center lid lift
      const lMid = pt(lm, 159, w, h);
      const rMid = pt(lm, 386, w, h);
      drawSoftRadial(ctx, lMid.x, lMid.y - faceW * 0.02, faceW * 0.055, faceW * 0.028, 0, lightRgb, m.eyeshadow.alpha * 0.34 * gain, "soft-light");
      drawSoftRadial(ctx, rMid.x, rMid.y - faceW * 0.02, faceW * 0.055, faceW * 0.028, 0, lightRgb, m.eyeshadow.alpha * 0.34 * gain, "soft-light");

      // Optional shimmer + delicate sparkle catchlights
      if (m.eyeshadow.finish === "shimmer") {
        const shimmerRgb = lightenRgb(rgb, 0.62);
        drawSoftRadial(ctx, lMid.x, lMid.y - faceW * 0.018, faceW * 0.052, faceW * 0.024, 0, shimmerRgb, m.eyeshadow.alpha * 0.42 * gain, "screen");
        drawSoftRadial(ctx, rMid.x, rMid.y - faceW * 0.018, faceW * 0.052, faceW * 0.024, 0, shimmerRgb, m.eyeshadow.alpha * 0.42 * gain, "screen");
        // Subtle inner-corner glow
        const lIn = pt(lm, 133, w, h);
        const rIn = pt(lm, 362, w, h);
        drawSoftRadial(ctx, lIn.x, lIn.y, faceW * 0.024, faceW * 0.02, 0, [255, 250, 245], m.eyeshadow.alpha * 0.28 * gain, "screen");
        drawSoftRadial(ctx, rIn.x, rIn.y, faceW * 0.024, faceW * 0.02, 0, [255, 250, 245], m.eyeshadow.alpha * 0.28 * gain, "screen");
      }
    }
  }

  // 7. EYELINER (thin, smooth tapered quadratic Bézier curve along upper lash line + optional small wing)
  if (m.eyeliner.alpha > 0.01) {
    const rgb = hexToRgb(m.eyeliner.hex);
    if (rgb) {
      const drawSmoothLiner = (lashIdxs: number[], outerIdx: number, innerIdx: number, browTailIdx: number) => {
        const pts = lashIdxs.map((idx) => pt(lm, idx, w, h));
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Draw segmented tapered curve (ultra-thin at inner corner, softly fuller at outer corner)
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          const midX = (p0.x + p1.x) * 0.5;
          const midY = (p0.y + p1.y) * 0.5;
          const t = (i + 1) / pts.length;
          const width = Math.max(0.8, faceW * (0.0028 + t * (0.0042 + m.eyeliner.alpha * 0.0048)));
          ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.min(0.88, (0.28 + t * 0.45) * (0.45 + m.eyeliner.alpha * 0.55))})`;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.quadraticCurveTo(p0.x, p0.y, midX, midY);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }

        // Optional small, delicate flick wing
        if (m.eyeliner.wing) {
          const outer = pt(lm, outerIdx, w, h);
          const inner = pt(lm, innerIdx, w, h);
          const tail = pt(lm, browTailIdx, w, h);
          const eyeLen = Math.hypot(outer.x - inner.x, outer.y - inner.y);
          const vx = tail.x - outer.x;
          const vy = tail.y - outer.y;
          const vLen = Math.hypot(vx, vy) || 1;
          const wingLen = eyeLen * (0.17 + m.eyeliner.alpha * 0.1);
          const wx = outer.x + (vx / vLen) * wingLen + Math.sign(outer.x - inner.x) * wingLen * 0.25;
          const wy = outer.y + (vy / vLen) * wingLen * 0.55;
          const baseW = Math.max(1.0, faceW * (0.005 + m.eyeliner.alpha * 0.004));

          // Tapered triangle flick so tip ends in a fine point
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.min(0.82, 0.35 + m.eyeliner.alpha * 0.5)})`;
          ctx.beginPath();
          ctx.moveTo(outer.x, outer.y - baseW * 0.55);
          ctx.lineTo(wx, wy);
          ctx.lineTo(outer.x, outer.y + baseW * 0.35);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };
      drawSmoothLiner(LEFT_UPPER_LASH, 33, 133, 70);
      drawSmoothLiner(RIGHT_UPPER_LASH, 263, 362, 300);
    }
  }

  // 8. MASCARA / LASHES (subtle darkening and lengthening at the upper lash line only)
  if (m.mascara.alpha > 0.01) {
    const a = m.mascara.alpha * 0.52;
    const drawLashes = (lashIdxs: number[], signOut: number) => {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.strokeStyle = `rgba(22, 16, 18, ${a})`;
      ctx.lineCap = "round";

      // Tight-line root darkening
      ctx.lineWidth = Math.max(0.9, faceW * 0.0055);
      ctx.beginPath();
      lashIdxs.slice(1).forEach((idx, k) => {
        const p = pt(lm, idx, w, h);
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      // Delicate fanned lash wisps — compute outward direction geometrically so it works for both mirrored and unmirrored faces
      ctx.lineWidth = Math.max(0.6, faceW * 0.0024);
      const lashLen = faceW * (0.012 + m.mascara.alpha * 0.009);
      const innerP = pt(lm, lashIdxs[0], w, h);
      const outerP = pt(lm, lashIdxs[lashIdxs.length - 1], w, h);
      const outDir = Math.sign(outerP.x - innerP.x) || signOut;
      for (let k = 2; k < lashIdxs.length; k++) {
        const p = pt(lm, lashIdxs[k], w, h);
        const progress = k / (lashIdxs.length - 1);
        const len = lashLen * (0.65 + progress * 0.5);
        const dx = outDir * len * (0.12 + progress * 0.42);
        const dy = -len * (0.94 - progress * 0.18);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(p.x + dx * 0.4, p.y + dy * 0.72, p.x + dx, p.y + dy);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawLashes(LEFT_UPPER_LASH, -1);
    drawLashes(RIGHT_UPPER_LASH, 1);
  }

  // 9. EYEBROWS (soft hair-like fill — subtle feathered shadow + directional micro-strokes, NOT a solid shape)
  if (m.brows.alpha > 0.01) {
    const rawRgb = hexToRgb(m.brows.hex);
    if (rawRgb) {
      const rgb = adaptRgb(rawRgb, gain, 0.35);
      const blur = Math.max(1.8, faceW * 0.012);
      const browPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, LEFT_BROW, w, h);
        tracePoly(c, lm, RIGHT_BROW, w, h);
      };
      // Very light diffused base powder
      drawFeatheredMask(ctx, w, h, browPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.brows.alpha * 0.22})`, blur, "multiply");

      // Hair-like strokes along brow arch (upper edge [70,63,105,66,107] & lower [46,53,52,65,55])
      const drawBrowHairs = (topIdxs: number[], botIdxs: number[]) => {
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.brows.alpha * 0.42})`;
        ctx.lineWidth = Math.max(0.7, faceW * 0.0028);
        ctx.lineCap = "round";
        const steps = 14;
        for (let s = 0; s < steps; s++) {
          const u = s / (steps - 1);
          const seg = Math.min(topIdxs.length - 2, Math.floor(u * (topIdxs.length - 1)));
          const local = u * (topIdxs.length - 1) - seg;
          const t0 = pt(lm, topIdxs[seg], w, h);
          const t1 = pt(lm, topIdxs[seg + 1], w, h);
          const b0 = pt(lm, botIdxs[seg], w, h);
          const b1 = pt(lm, botIdxs[seg + 1], w, h);
          const tx = t0.x + (t1.x - t0.x) * local;
          const ty = t0.y + (t1.y - t0.y) * local;
          const bx = b0.x + (b1.x - b0.x) * local;
          const by = b0.y + (b1.y - b0.y) * local;
          // Angle hairs upward near inner brow and sleekly outward toward tail
          const mx = (tx + bx) * 0.5;
          const my = (ty + by) * 0.5;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(mx, my, tx + (t1.x - t0.x) * 0.14, ty);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawBrowHairs([107, 66, 105, 63, 70], [55, 65, 52, 53, 46]);
      drawBrowHairs([336, 296, 334, 293, 300], [285, 295, 282, 283, 276]);
    }
  }

  // 10. LIPSTICK & LIP GLOSS (hue/saturation 'color' blend preserves real lip lines, texture & highlights)
  if (m.lips.alpha > 0.01) {
    const rawRgb = hexToRgb(m.lips.hex);
    if (rawRgb) {
      const rgb = adaptRgb(rawRgb, gain, 0.45);
      const blur = Math.max(1.8, faceW * 0.011);
      const lipPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, LIPS_OUTER, w, h);
        tracePoly(c, lm, LIPS_INNER, w, h, true);
      };

      // Primary hue/saturation shift — preserves 100% of real lip luminance, texture, creases & natural highlights
      drawFeatheredMask(
        ctx,
        w,
        h,
        lipPath,
        `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.min(0.92, m.lips.alpha * 0.95)})`,
        blur,
        "color",
        "evenodd"
      );

      // Gentle depth tint so deeper lip shades look rich while staying translucent
      drawFeatheredMask(
        ctx,
        w,
        h,
        lipPath,
        `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.lips.alpha * (m.lips.finish === "matte" ? 0.36 : 0.28)})`,
        blur * 0.9,
        "multiply",
        "evenodd"
      );

      // Matte velvet softness vs glossy hydration
      if (m.lips.finish === "matte") {
        drawFeatheredMask(
          ctx,
          w,
          h,
          lipPath,
          `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.lips.alpha * 0.16})`,
          blur,
          "soft-light",
          "evenodd"
        );
      }

      // Optional soft-feathered lip liner
      if (m.lips.liner) {
        const lRgb = adaptRgb(hexToRgb(m.lips.linerHex) ?? darkenRgb(rgb, 0.68), gain, 0.4);
        const scratch = ensureCanvas("mask", w, h);
        if (scratch?.ctx) {
          const s = scratch.ctx;
          s.save();
          s.strokeStyle = `rgba(${lRgb[0]},${lRgb[1]},${lRgb[2]},${Math.min(0.65, m.lips.alpha * 0.7)})`;
          s.lineWidth = Math.max(1.2, faceW * 0.007);
          s.lineJoin = "round";
          s.beginPath();
          tracePoly(s, lm, LIPS_OUTER, w, h);
          s.stroke();
          s.restore();

          ctx.save();
          ctx.globalCompositeOperation = "multiply";
          ctx.filter = `blur(${Math.max(1.2, faceW * 0.006).toFixed(1)}px)`;
          ctx.drawImage(scratch.canvas, 0, 0);
          ctx.restore();
        }
      }

      // Glossy finish: natural curved specular sheen following lower-lip contour
      if (m.lips.finish === "glossy") {
        const pLeft = pt(lm, 84, w, h);
        const pMid = pt(lm, 17, w, h);
        const pRight = pt(lm, 314, w, h);
        const pInMid = pt(lm, 14, w, h);
        const lipW = Math.hypot(pt(lm, 291, w, h).x - pt(lm, 61, w, h).x, pt(lm, 291, w, h).y - pt(lm, 61, w, h).y);
        const gy = (pMid.y + pInMid.y) * 0.52;
        const glossA = Math.min(0.56, m.lips.alpha * 0.58 * Math.min(1.15, gain));

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.strokeStyle = `rgba(255, 250, 252, ${glossA})`;
        ctx.lineWidth = Math.max(1.6, lipW * 0.055);
        ctx.lineCap = "round";
        ctx.filter = `blur(${Math.max(1.6, lipW * 0.032).toFixed(1)}px)`;
        ctx.beginPath();
        ctx.moveTo((pLeft.x + pMid.x) * 0.5, (pLeft.y + gy) * 0.5);
        ctx.quadraticCurveTo(pMid.x, gy + lipW * 0.015, (pRight.x + pMid.x) * 0.5, (pRight.y + gy) * 0.5);
        ctx.stroke();
        ctx.restore();

        // Subtle crisp center micro-glint
        drawSoftRadial(ctx, pMid.x, gy, lipW * 0.14, lipW * 0.038, 0, [255, 255, 255], glossA * 0.72, "screen");
      }
    }
  }

  ctx.globalCompositeOperation = "source-over";
}
