"use client";
import { hexToRgb } from "@/lib/color";
import {
  FACE_OVAL,
  LEFT_BROW,
  LEFT_EYE_CONTOUR,
  LEFT_EYELID,
  LEFT_UNDER_EYE,
  LEFT_UPPER_LASH,
  LIPS_INNER,
  LIPS_OUTER,
  RIGHT_BROW,
  RIGHT_EYE_CONTOUR,
  RIGHT_EYELID,
  RIGHT_UNDER_EYE,
  RIGHT_UPPER_LASH,
  zoneCenter,
} from "@/lib/face-analysis";

export type LM = { x: number; y: number }[];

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
};

let scratchCanvas: HTMLCanvasElement | null = null;

function getScratch(w: number, h: number) {
  if (typeof document === "undefined") return null;
  if (!scratchCanvas) scratchCanvas = document.createElement("canvas");
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  const sctx = scratchCanvas.getContext("2d");
  if (sctx) sctx.clearRect(0, 0, w, h);
  return { canvas: scratchCanvas, ctx: sctx };
}

function tracePoly(ctx: CanvasRenderingContext2D, lm: LM, idxs: number[], w: number, h: number, reverse = false) {
  const list = reverse ? [...idxs].reverse() : idxs;
  list.forEach((idx, k) => {
    const p = lm[idx];
    if (!p) return;
    if (k === 0) ctx.moveTo(p.x * w, p.y * h);
    else ctx.lineTo(p.x * w, p.y * h);
  });
  ctx.closePath();
}

function drawSoftPolygon(
  target: CanvasRenderingContext2D,
  lm: LM,
  w: number,
  h: number,
  drawPath: (c: CanvasRenderingContext2D) => void,
  fillStyle: string,
  blurPx: number,
  composite: GlobalCompositeOperation,
  fillRule: CanvasFillRule = "nonzero"
) {
  const scratch = getScratch(w, h);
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

function pt(lm: LM, i: number, w: number, h: number) {
  return { x: lm[i].x * w, y: lm[i].y * h };
}

function drawSoftBlob(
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
  if (alpha <= 0.005 || rx <= 1 || ry <= 1) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`);
  g.addColorStop(0.6, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha * 0.45})`);
  g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
  ctx.globalCompositeOperation = composite;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function darkenRgb(rgb: [number, number, number], factor = 0.72): [number, number, number] {
  return [Math.round(rgb[0] * factor), Math.round(rgb[1] * factor), Math.round(rgb[2] * factor)];
}

/**
 * Renders full virtual makeup onto ctx in realistic layer order:
 * Foundation -> Concealer -> Contour -> Highlighter -> Blush -> Eyeshadow -> Eyeliner -> Mascara -> Brows -> Lips.
 */
export function paintFullMakeup(
  ctx: CanvasRenderingContext2D,
  lm: LM,
  w: number,
  h: number,
  m: MakeupState
) {
  const faceW = Math.hypot((lm[234].x - lm[454].x) * w, (lm[234].y - lm[454].y) * h);
  if (!Number.isFinite(faceW) || faceW < 20) return;

  // 1. Foundation (full face oval minus eyes and lips, feathered edges)
  if (m.foundation.alpha > 0.01) {
    const rgb = hexToRgb(m.foundation.hex);
    if (rgb) {
      const baseAlpha = m.foundation.alpha * (m.foundation.finish === "matte" ? 0.52 : 0.44);
      const blur = Math.max(4, faceW * 0.032);
      const maskPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, FACE_OVAL, w, h);
        tracePoly(c, lm, LEFT_EYE_CONTOUR, w, h, true);
        tracePoly(c, lm, RIGHT_EYE_CONTOUR, w, h, true);
        tracePoly(c, lm, LIPS_OUTER, w, h, true);
      };
      drawSoftPolygon(
        ctx,
        lm,
        w,
        h,
        maskPath,
        `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${baseAlpha})`,
        blur,
        "source-over",
        "evenodd"
      );
      drawSoftPolygon(
        ctx,
        lm,
        w,
        h,
        maskPath,
        `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${baseAlpha * 0.55})`,
        blur * 0.7,
        m.foundation.finish === "matte" ? "multiply" : "soft-light",
        "evenodd"
      );
      if (m.foundation.finish === "dewy") {
        // Subtle radiant T-zone / cheek center dew
        const lc = zoneCenter(lm as never, "leftCheek");
        const rc = zoneCenter(lm as never, "rightCheek");
        drawSoftBlob(ctx, lc.x * w, lc.y * h - faceW * 0.05, faceW * 0.14, faceW * 0.09, 0, [255, 248, 240], m.foundation.alpha * 0.2, "screen");
        drawSoftBlob(ctx, rc.x * w, rc.y * h - faceW * 0.05, faceW * 0.14, faceW * 0.09, 0, [255, 248, 240], m.foundation.alpha * 0.2, "screen");
      }
    }
  }

  // 2. Concealer (under-eye brightening & neutralizing)
  if (m.concealer.alpha > 0.01) {
    const rgb = hexToRgb(m.concealer.hex);
    if (rgb) {
      const blur = Math.max(3, faceW * 0.025);
      const a = m.concealer.alpha * 0.52;
      const underPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, LEFT_UNDER_EYE, w, h);
        tracePoly(c, lm, RIGHT_UNDER_EYE, w, h);
      };
      drawSoftPolygon(ctx, lm, w, h, underPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`, blur, "source-over");
      drawSoftPolygon(ctx, lm, w, h, underPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a * 0.45})`, blur, "soft-light");
    }
  }

  // 3. Contour (cheekbone hollows, forehead perimeter, subtle nose sides)
  if (m.contour.alpha > 0.01) {
    const rgb = hexToRgb(m.contour.hex);
    if (rgb) {
      const a = m.contour.alpha * 0.55;
      // Left & right cheek hollows
      const lTop = pt(lm, 234, w, h);
      const lMid = pt(lm, 207, w, h);
      const lAngle = Math.atan2(lMid.y - lTop.y, lMid.x - lTop.x);
      drawSoftBlob(ctx, (lTop.x + lMid.x) * 0.5, (lTop.y + lMid.y) * 0.5 + faceW * 0.02, faceW * 0.17, faceW * 0.055, lAngle, rgb, a, "multiply");

      const rTop = pt(lm, 454, w, h);
      const rMid = pt(lm, 427, w, h);
      const rAngle = Math.atan2(rMid.y - rTop.y, rMid.x - rTop.x);
      drawSoftBlob(ctx, (rTop.x + rMid.x) * 0.5, (rTop.y + rMid.y) * 0.5 + faceW * 0.02, faceW * 0.17, faceW * 0.055, rAngle, rgb, a, "multiply");

      // Forehead temples
      const fl = pt(lm, 103, w, h);
      const fr = pt(lm, 332, w, h);
      drawSoftBlob(ctx, fl.x, fl.y, faceW * 0.14, faceW * 0.06, -0.35, rgb, a * 0.65, "multiply");
      drawSoftBlob(ctx, fr.x, fr.y, faceW * 0.14, faceW * 0.06, 0.35, rgb, a * 0.65, "multiply");

      // Subtle nose bridge sides
      const nl = pt(lm, 196, w, h);
      const nr = pt(lm, 419, w, h);
      drawSoftBlob(ctx, nl.x, nl.y, faceW * 0.028, faceW * 0.11, 0.08, rgb, a * 0.45, "multiply");
      drawSoftBlob(ctx, nr.x, nr.y, faceW * 0.028, faceW * 0.11, -0.08, rgb, a * 0.45, "multiply");
    }
  }

  // 4. Highlighter (upper cheekbones, nose bridge, forehead center, cupid's bow)
  if (m.highlighter.alpha > 0.01) {
    const rgb = hexToRgb(m.highlighter.hex);
    if (rgb) {
      const a = m.highlighter.alpha * 0.58;
      const lHigh = pt(lm, 116, w, h);
      const rHigh = pt(lm, 345, w, h);
      const lCheek = pt(lm, 50, w, h);
      const rCheek = pt(lm, 280, w, h);
      drawSoftBlob(ctx, (lHigh.x + lCheek.x) * 0.5, (lHigh.y + lCheek.y) * 0.5 - faceW * 0.015, faceW * 0.13, faceW * 0.048, -0.32, rgb, a, "screen");
      drawSoftBlob(ctx, (rHigh.x + rCheek.x) * 0.5, (rHigh.y + rCheek.y) * 0.5 - faceW * 0.015, faceW * 0.13, faceW * 0.048, 0.32, rgb, a, "screen");

      const noseBridge = pt(lm, 197, w, h);
      const noseTip = pt(lm, 4, w, h);
      drawSoftBlob(ctx, noseBridge.x, noseBridge.y, faceW * 0.022, faceW * 0.09, 0, rgb, a * 0.72, "screen");
      drawSoftBlob(ctx, noseTip.x, noseTip.y - faceW * 0.01, faceW * 0.032, faceW * 0.026, 0, rgb, a * 0.78, "screen");

      const fh = pt(lm, 151, w, h);
      drawSoftBlob(ctx, fh.x, fh.y, faceW * 0.09, faceW * 0.045, 0, rgb, a * 0.42, "screen");

      const bow = pt(lm, 0, w, h);
      drawSoftBlob(ctx, bow.x, bow.y - faceW * 0.012, faceW * 0.035, faceW * 0.015, 0, rgb, a * 0.55, "screen");
    }
  }

  // 5. Blush (soft feathered apples + subtle upward sweep)
  if (m.blush.alpha > 0.01) {
    const rgb = hexToRgb(m.blush.hex);
    if (rgb) {
      for (const zone of ["leftCheek", "rightCheek"] as const) {
        const c = zoneCenter(lm as never, zone);
        const cx = c.x * w;
        const cy = c.y * h - faceW * 0.025;
        const rx = faceW * 0.165;
        const ry = faceW * 0.115;
        const tilt = zone === "leftCheek" ? -0.25 : 0.25;
        drawSoftBlob(ctx, cx, cy, rx, ry, tilt, rgb, m.blush.alpha * 0.72, "multiply");
        if (m.blush.finish === "shimmer") {
          drawSoftBlob(ctx, cx, cy - faceW * 0.015, rx * 0.65, ry * 0.55, tilt, [255, 240, 245], m.blush.alpha * 0.24, "screen");
        }
      }
    }
  }

  // 6. Eyeshadow (upper eyelids: matte or shimmer)
  if (m.eyeshadow.alpha > 0.01) {
    const rgb = hexToRgb(m.eyeshadow.hex);
    if (rgb) {
      const blur = Math.max(2.5, faceW * 0.02);
      const lidPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, LEFT_EYELID, w, h);
        tracePoly(c, lm, RIGHT_EYELID, w, h);
      };
      drawSoftPolygon(ctx, lm, w, h, lidPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.eyeshadow.alpha * 0.78})`, blur, "multiply");
      if (m.eyeshadow.finish === "shimmer") {
        // Luminous pearlescent lid sheen on center of both lids
        const lLid = pt(lm, 159, w, h);
        const rLid = pt(lm, 386, w, h);
        const shimmerRgb: [number, number, number] = [
          Math.min(255, rgb[0] + 75),
          Math.min(255, rgb[1] + 75),
          Math.min(255, rgb[2] + 75),
        ];
        drawSoftBlob(ctx, lLid.x, lLid.y - faceW * 0.022, faceW * 0.065, faceW * 0.032, 0, shimmerRgb, m.eyeshadow.alpha * 0.65, "screen");
        drawSoftBlob(ctx, rLid.x, rLid.y - faceW * 0.022, faceW * 0.065, faceW * 0.032, 0, shimmerRgb, m.eyeshadow.alpha * 0.65, "screen");
      }
    }
  }

  // 7. Eyeliner (upper lash line + optional smooth wing)
  if (m.eyeliner.alpha > 0.01) {
    const rgb = hexToRgb(m.eyeliner.hex);
    if (rgb) {
      const baseWidth = Math.max(1.2, faceW * (0.0065 + m.eyeliner.alpha * 0.008));
      const drawLiner = (lashIdxs: number[], outerIdx: number, innerIdx: number, browTailIdx: number) => {
        ctx.save();
        ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.min(0.95, 0.35 + m.eyeliner.alpha * 0.65)})`;
        ctx.lineWidth = baseWidth;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        lashIdxs.forEach((idx, k) => {
          const p = pt(lm, idx, w, h);
          if (k === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        if (m.eyeliner.wing) {
          const outer = pt(lm, outerIdx, w, h);
          const inner = pt(lm, innerIdx, w, h);
          const tail = pt(lm, browTailIdx, w, h);
          const eyeLen = Math.hypot(outer.x - inner.x, outer.y - inner.y);
          const vx = tail.x - outer.x;
          const vy = tail.y - outer.y;
          const vLen = Math.hypot(vx, vy) || 1;
          const wingLen = eyeLen * (0.28 + m.eyeliner.alpha * 0.14);
          // Slight outward-upward wing vector angled cleanly toward brow tail
          const wx = outer.x + (vx / vLen) * wingLen + Math.sign(outer.x - inner.x) * wingLen * 0.32;
          const wy = outer.y + (vy / vLen) * wingLen * 0.65;
          ctx.lineTo(wx, wy);
        }
        ctx.stroke();
        ctx.restore();
      };
      drawLiner(LEFT_UPPER_LASH, 33, 133, 70);
      drawLiner(RIGHT_UPPER_LASH, 263, 362, 300);
    }
  }

  // 8. Mascara / Lash Effect (subtle lash-root darkening + delicate upward lash wisps)
  if (m.mascara.alpha > 0.01) {
    const a = m.mascara.alpha * 0.65;
    const drawLashes = (lashIdxs: number[], signOut: number) => {
      ctx.save();
      ctx.strokeStyle = `rgba(24, 18, 20, ${a})`;
      ctx.lineCap = "round";
      // Soft root thickening
      ctx.lineWidth = Math.max(1.1, faceW * 0.0085);
      ctx.beginPath();
      lashIdxs.slice(1).forEach((idx, k) => {
        const p = pt(lm, idx, w, h);
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      // Delicate fanned lash wisps
      ctx.lineWidth = Math.max(0.8, faceW * 0.0035);
      const lashLen = faceW * (0.018 + m.mascara.alpha * 0.012);
      for (let k = 2; k < lashIdxs.length; k++) {
        const p = pt(lm, lashIdxs[k], w, h);
        const progress = k / (lashIdxs.length - 1);
        const len = lashLen * (0.7 + progress * 0.55);
        const dx = signOut * len * (0.15 + progress * 0.45);
        const dy = -len * (0.92 - progress * 0.2);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(p.x + dx * 0.45, p.y + dy * 0.7, p.x + dx, p.y + dy);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawLashes(LEFT_UPPER_LASH, -1);
    drawLashes(RIGHT_UPPER_LASH, 1);
  }

  // 9. Eyebrows (natural feathered fill & tint)
  if (m.brows.alpha > 0.01) {
    const rgb = hexToRgb(m.brows.hex);
    if (rgb) {
      const blur = Math.max(1.2, faceW * 0.009);
      const browPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, LEFT_BROW, w, h);
        tracePoly(c, lm, RIGHT_BROW, w, h);
      };
      drawSoftPolygon(ctx, lm, w, h, browPath, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.brows.alpha * 0.62})`, blur, "multiply");
    }
  }

  // 10. Lipstick / Lip Gloss + Optional Lip Liner
  if (m.lips.alpha > 0.01) {
    const rgb = hexToRgb(m.lips.hex);
    if (rgb) {
      const blur = Math.max(1.2, faceW * 0.007);
      const lipPath = (c: CanvasRenderingContext2D) => {
        tracePoly(c, lm, LIPS_OUTER, w, h);
        tracePoly(c, lm, LIPS_INNER, w, h, true);
      };

      // Base pigment
      drawSoftPolygon(
        ctx,
        lm,
        w,
        h,
        lipPath,
        `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.lips.alpha * (m.lips.finish === "matte" ? 0.92 : 0.78)})`,
        blur,
        "multiply",
        "evenodd"
      );

      // Velvet/color richness pass
      drawSoftPolygon(
        ctx,
        lm,
        w,
        h,
        lipPath,
        `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${m.lips.alpha * (m.lips.finish === "matte" ? 0.25 : 0.45)})`,
        blur * 0.7,
        "soft-light",
        "evenodd"
      );

      // Optional lip liner around outer contour
      if (m.lips.liner) {
        const lRgb = hexToRgb(m.lips.linerHex) ?? darkenRgb(rgb, 0.7);
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.strokeStyle = `rgba(${lRgb[0]},${lRgb[1]},${lRgb[2]},${Math.min(0.85, m.lips.alpha * 0.88)})`;
        ctx.lineWidth = Math.max(1.4, faceW * 0.009);
        ctx.lineJoin = "round";
        ctx.beginPath();
        tracePoly(ctx, lm, LIPS_OUTER, w, h);
        ctx.stroke();
        ctx.restore();
      }

      // Glossy specular sheen along lower lip
      if (m.lips.finish === "glossy") {
        const lowCenter = pt(lm, 17, w, h);
        const innerLow = pt(lm, 14, w, h);
        const lipLeft = pt(lm, 61, w, h);
        const lipRight = pt(lm, 291, w, h);
        const lipW = Math.hypot(lipRight.x - lipLeft.x, lipRight.y - lipLeft.y);
        const gy = (lowCenter.y + innerLow.y) * 0.52;
        drawSoftBlob(ctx, lowCenter.x, gy, lipW * 0.24, lipW * 0.065, 0, [255, 255, 255], Math.min(0.68, m.lips.alpha * 0.72), "screen");
        // Subtle twin sparkle catchlights
        drawSoftBlob(ctx, lowCenter.x - lipW * 0.1, gy - lipW * 0.01, lipW * 0.07, lipW * 0.025, -0.1, [255, 255, 255], Math.min(0.55, m.lips.alpha * 0.6), "screen");
        drawSoftBlob(ctx, lowCenter.x + lipW * 0.1, gy - lipW * 0.01, lipW * 0.07, lipW * 0.025, 0.1, [255, 255, 255], Math.min(0.55, m.lips.alpha * 0.6), "screen");
      }
    }
  }

  ctx.globalCompositeOperation = "source-over";
}
