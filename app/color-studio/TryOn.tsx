"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyzeImage, getLandmarker, NoFaceError } from "@/lib/face-analysis";
import { deltaE, type Lab, type Undertone } from "@/lib/color";
import { SEASONS, type Season } from "@/lib/beauty-data";
import { ConsentScreen, useProcessingConsent } from "@/components/ConsentGate";
import { Notice, SwatchDot } from "@/components/ui";
import { CameraIcon, UploadIcon } from "@/components/icons";
import { useUser } from "@/components/UserProvider";
import { api } from "@/lib/client";
import { LandmarkSmoother } from "./one-euro-filter";
import { paintFullMakeup, sampleFaceLighting, type LightingSample, type LM, type MakeupState } from "./tryon-renderer";

type ToneInput = { hex: string; lab: Lab; undertone: Undertone } | null;
type CatTab = "face" | "cheeks" | "eyes" | "brows" | "lips";
type PresetId = "natural" | "soft_glam" | "glam";
type Swatch = { name: string; hex: string; brand?: string };
export type IncomingShade = {
  brand: string;
  product?: string | null;
  shade_name: string;
  category: "lipstick" | "blush" | "foundation" | "eyeshadow";
  hex: string;
  finish?: string | null;
};

const FALLBACK_FOUNDATIONS: Swatch[] = [
  { name: "Porcelain Ivory", hex: "#F2D7C5" },
  { name: "Warm Sand", hex: "#E3BC9E" },
  { name: "Golden Beige", hex: "#D6A885" },
  { name: "Honey Tan", hex: "#C28E68" },
  { name: "Caramel Bronze", hex: "#A46F4B" },
  { name: "Rich Espresso", hex: "#764A32" },
];

const CONCEALER_SHADES: Swatch[] = [
  { name: "Fair Bright", hex: "#F7E2D2" },
  { name: "Soft Ivory", hex: "#EED0BA" },
  { name: "Peach Corrector", hex: "#E9B596" },
  { name: "Warm Honey", hex: "#D7A984" },
  { name: "Golden Amber", hex: "#BA835C" },
  { name: "Deep Caramel", hex: "#8E5B3E" },
];

const CONTOUR_SHADES: Swatch[] = [
  { name: "Cool Taupe", hex: "#8D756A" },
  { name: "Soft Bronze", hex: "#9A6E53" },
  { name: "Warm Sculpt", hex: "#7E563F" },
  { name: "Deep Cocoa", hex: "#5A3828" },
];

const HIGHLIGHT_SHADES: Swatch[] = [
  { name: "Soft Pearl", hex: "#FFF4EC" },
  { name: "Champagne Glow", hex: "#FBE5C8" },
  { name: "Rose Gold", hex: "#F7D3CE" },
  { name: "Warm Gold", hex: "#F4D19B" },
];

const LINER_SHADES: Swatch[] = [
  { name: "Jet Black", hex: "#1B1719" },
  { name: "Espresso Brown", hex: "#432C24" },
  { name: "Soft Charcoal", hex: "#44424A" },
  { name: "Deep Plum", hex: "#4D263C" },
  { name: "Warm Bronze", hex: "#6B452E" },
];

const BROW_SHADES: Swatch[] = [
  { name: "Soft Black", hex: "#2A2426" },
  { name: "Dark Espresso", hex: "#443028" },
  { name: "Medium Brown", hex: "#664A3A" },
  { name: "Warm Taupe", hex: "#856B58" },
  { name: "Soft Auburn", hex: "#7A4632" },
];

const ALL_LIPS: Swatch[] = (Object.keys(SEASONS) as Season[]).flatMap((s) => SEASONS[s].lipstick);
const ALL_BLUSH: Swatch[] = (Object.keys(SEASONS) as Season[]).flatMap((s) => SEASONS[s].blush);
const ALL_SHADOW: Swatch[] = (Object.keys(SEASONS) as Season[]).flatMap((s) => SEASONS[s].eyeshadow);

function dedupeSwatches(list: Swatch[]) {
  const seen = new Set<string>();
  return list.filter((x) => {
    const k = x.hex.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function buildPresetLook(preset: PresetId, season: Season | null, tone: ToneInput, foundationPick?: Swatch): MakeupState {
  const lipIdx = preset === "glam" ? 2 : preset === "soft_glam" ? 1 : 0;
  const seasonLips = season ? SEASONS[season].lipstick : ALL_LIPS;
  const seasonBlush = season ? SEASONS[season].blush : ALL_BLUSH;
  const seasonShadow = season ? SEASONS[season].eyeshadow : ALL_SHADOW;

  const lip = seasonLips[lipIdx % seasonLips.length] ?? ALL_LIPS[0];
  const blush = seasonBlush[(preset === "glam" ? 1 : 0) % seasonBlush.length] ?? ALL_BLUSH[0];
  const shadow = seasonShadow[(preset === "glam" ? 1 : 0) % seasonShadow.length] ?? ALL_SHADOW[0];
  const fnd = foundationPick ?? (tone ? { name: "Your Skin Match", hex: tone.hex } : FALLBACK_FOUNDATIONS[1]);
  const highlight = tone?.undertone === "cool" ? HIGHLIGHT_SHADES[0] : tone?.undertone === "warm" ? HIGHLIGHT_SHADES[1] : HIGHLIGHT_SHADES[2];
  const contour = tone?.undertone === "cool" ? CONTOUR_SHADES[0] : CONTOUR_SHADES[1];
  const concealer = tone
    ? tone.lab.L > 68
      ? CONCEALER_SHADES[0]
      : tone.lab.L > 56
      ? CONCEALER_SHADES[1]
      : tone.lab.L > 44
      ? CONCEALER_SHADES[3]
      : CONCEALER_SHADES[4]
    : CONCEALER_SHADES[1];

  if (preset === "natural") {
    return {
      foundation: { hex: fnd.hex, name: fnd.name, alpha: 0.2, finish: "natural" },
      concealer: { hex: concealer.hex, name: concealer.name, alpha: 0.18 },
      contour: { hex: contour.hex, name: contour.name, alpha: 0.14 },
      highlighter: { hex: highlight.hex, name: highlight.name, alpha: 0.18 },
      blush: { hex: blush.hex, name: blush.name, alpha: 0.24, finish: "matte" },
      eyeshadow: { hex: shadow.hex, name: shadow.name, alpha: 0.18, finish: "matte" },
      eyeliner: { hex: LINER_SHADES[1].hex, name: LINER_SHADES[1].name, alpha: 0.24, wing: false },
      mascara: { alpha: 0.25 },
      brows: { hex: BROW_SHADES[2].hex, name: BROW_SHADES[2].name, alpha: 0.22 },
      lips: { hex: lip.hex, name: lip.name, alpha: 0.34, finish: "glossy", liner: false, linerHex: lip.hex },
      softGlow: { enabled: false, alpha: 0.28 },
    };
  }

  if (preset === "soft_glam") {
    return {
      foundation: { hex: fnd.hex, name: fnd.name, alpha: 0.28, finish: "dewy" },
      concealer: { hex: concealer.hex, name: concealer.name, alpha: 0.26 },
      contour: { hex: contour.hex, name: contour.name, alpha: 0.24 },
      highlighter: { hex: highlight.hex, name: highlight.name, alpha: 0.3 },
      blush: { hex: blush.hex, name: blush.name, alpha: 0.32, finish: "shimmer" },
      eyeshadow: { hex: shadow.hex, name: shadow.name, alpha: 0.32, finish: "shimmer" },
      eyeliner: { hex: LINER_SHADES[1].hex, name: LINER_SHADES[1].name, alpha: 0.38, wing: false },
      mascara: { alpha: 0.36 },
      brows: { hex: BROW_SHADES[1].hex, name: BROW_SHADES[1].name, alpha: 0.28 },
      lips: { hex: lip.hex, name: lip.name, alpha: 0.44, finish: "glossy", liner: true, linerHex: lip.hex },
      softGlow: { enabled: true, alpha: 0.3 },
    };
  }

  // Glam
  return {
    foundation: { hex: fnd.hex, name: fnd.name, alpha: 0.36, finish: "matte" },
    concealer: { hex: concealer.hex, name: concealer.name, alpha: 0.34 },
    contour: { hex: contour.hex, name: contour.name, alpha: 0.36 },
    highlighter: { hex: highlight.hex, name: highlight.name, alpha: 0.42 },
    blush: { hex: blush.hex, name: blush.name, alpha: 0.38, finish: "shimmer" },
    eyeshadow: { hex: shadow.hex, name: shadow.name, alpha: 0.46, finish: "shimmer" },
    eyeliner: { hex: LINER_SHADES[0].hex, name: LINER_SHADES[0].name, alpha: 0.52, wing: true },
    mascara: { alpha: 0.48 },
    brows: { hex: BROW_SHADES[1].hex, name: BROW_SHADES[1].name, alpha: 0.36 },
    lips: { hex: lip.hex, name: lip.name, alpha: 0.58, finish: "matte", liner: true, linerHex: lip.hex },
    softGlow: { enabled: true, alpha: 0.32 },
  };
}

function makeBareLook(current: MakeupState): MakeupState {
  return {
    foundation: { ...current.foundation, alpha: 0 },
    concealer: { ...current.concealer, alpha: 0 },
    contour: { ...current.contour, alpha: 0 },
    highlighter: { ...current.highlighter, alpha: 0 },
    blush: { ...current.blush, alpha: 0 },
    eyeshadow: { ...current.eyeshadow, alpha: 0 },
    eyeliner: { ...current.eyeliner, alpha: 0 },
    mascara: { alpha: 0 },
    brows: { ...current.brows, alpha: 0 },
    lips: { ...current.lips, alpha: 0, liner: false },
    softGlow: { ...current.softGlow, enabled: false },
  };
}

/** Realistic, skin-texture-preserving virtual makeup try-on (runs 100% locally in the browser). */
export function TryOn({ season, tone = null, incomingShade = null }: { season: Season | null; tone?: ToneInput; incomingShade?: IncomingShade | null }) {
  const { consent, give } = useProcessingConsent();
  const { user } = useUser();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const smootherRef = useRef(new LandmarkSmoother(6.0, 18.0, 1.0));
  const lastDetectTsRef = useRef(0);
  const lightingRef = useRef<LightingSample>({ avgL: 160, gain: 1, skinRgb: [205, 165, 140] });
  const frameCountRef = useRef(0);
  const photoRef = useRef<{ canvas: HTMLCanvasElement; lm: LM; lighting: LightingSample } | null>(null);

  const [cat, setCat] = useState<CatTab>("face");
  const [activePreset, setActivePreset] = useState<PresetId | null>("natural");
  const [previewShade, setPreviewShade] = useState<IncomingShade | null>(incomingShade);
  const [running, setRunning] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [faceFound, setFaceFound] = useState(true);
  const [compareOn, setCompareOn] = useState(false);
  const [splitPct, setSplitPct] = useState(50);
  const [saved, setSaved] = useState<string | null>(null);
  const [dbFoundations, setDbFoundations] = useState<Swatch[]>([]);

  const [look, setLook] = useState<MakeupState>(() => buildPresetLook("natural", season, tone));
  const lookRef = useRef(look);
  const compareRef = useRef({ on: false, pct: 50 });

  const lipsList = useMemo(() => dedupeSwatches(season ? SEASONS[season].lipstick : ALL_LIPS).slice(0, 12), [season]);
  const blushList = useMemo(() => dedupeSwatches(season ? SEASONS[season].blush : ALL_BLUSH).slice(0, 12), [season]);
  const shadowList = useMemo(() => dedupeSwatches(season ? SEASONS[season].eyeshadow : ALL_SHADOW).slice(0, 12), [season]);
  const foundationList = useMemo(
    () => dedupeSwatches([...(tone ? [{ name: "Your measured tone", hex: tone.hex }] : []), ...dbFoundations, ...FALLBACK_FOUNDATIONS]).slice(0, 10),
    [tone, dbFoundations]
  );

  // Load real foundation shades from skin_tones DB matched to user's skin tone/undertone
  useEffect(() => {
    let active = true;
    const sp = new URLSearchParams();
    if (tone?.undertone) sp.set("undertone", tone.undertone);
    fetch(`/api/shades?${sp}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !Array.isArray(d?.shades) || !d.shades.length) return;
        type ShadeItem = { brand?: string; product?: string; shade_name?: string; hex: string; lightness?: number; lab_a?: number; lab_b?: number };
        let shades = d.shades as ShadeItem[];
        if (tone?.lab) {
          shades = [...shades].sort((a, b) => {
            const da = a.lightness != null && a.lab_a != null && a.lab_b != null ? deltaE(tone.lab, { L: a.lightness, a: a.lab_a, b: a.lab_b }) : 999;
            const db = b.lightness != null && b.lab_a != null && b.lab_b != null ? deltaE(tone.lab, { L: b.lightness, a: b.lab_a, b: b.lab_b }) : 999;
            return da - db;
          });
        }
        const picks: Swatch[] = shades.slice(0, 8).map((s) => ({
          name: [s.brand, s.shade_name ?? s.product].filter(Boolean).join(" · ").slice(0, 42) || s.hex,
          hex: s.hex,
          brand: s.brand,
        }));
        setDbFoundations(picks);
        if (picks[0] && tone) {
          setLook((prev) => ({ ...prev, foundation: { ...prev.foundation, hex: picks[0].hex, name: picks[0].name } }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [tone]);

  // Apply incoming brand shade selected from Beauty Shelf or International Makeup
  useEffect(() => {
    if (!incomingShade || !/^#[0-9a-f]{6}$/i.test(incomingShade.hex)) return;
    setPreviewShade(incomingShade);
    setActivePreset(null);
    const label = `${incomingShade.brand} · ${incomingShade.shade_name}`;
    const f = (incomingShade.finish ?? "").toLowerCase();
    if (incomingShade.category === "lipstick") {
      setCat("lips");
      setLook((prev) => ({
        ...prev,
        lips: {
          ...prev.lips,
          hex: incomingShade.hex,
          name: label,
          linerHex: incomingShade.hex,
          alpha: Math.max(0.42, prev.lips.alpha),
          finish: /gloss|shine|oil|satin|dewy/.test(f) ? "glossy" : "matte",
        },
      }));
    } else if (incomingShade.category === "blush") {
      setCat("cheeks");
      setLook((prev) => ({
        ...prev,
        blush: {
          ...prev.blush,
          hex: incomingShade.hex,
          name: label,
          alpha: Math.max(0.32, prev.blush.alpha),
          finish: /shimmer|dewy|glow|luminous/.test(f) ? "shimmer" : "matte",
        },
      }));
    } else if (incomingShade.category === "foundation") {
      setCat("face");
      setLook((prev) => ({
        ...prev,
        foundation: {
          ...prev.foundation,
          hex: incomingShade.hex,
          name: label,
          alpha: Math.max(0.3, prev.foundation.alpha),
          finish: /matte/.test(f) ? "matte" : /dewy|glow|radiant|luminous/.test(f) ? "dewy" : "natural",
        },
      }));
    } else if (incomingShade.category === "eyeshadow") {
      setCat("eyes");
      setLook((prev) => ({
        ...prev,
        eyeshadow: {
          ...prev.eyeshadow,
          hex: incomingShade.hex,
          name: label,
          alpha: Math.max(0.34, prev.eyeshadow.alpha),
          finish: /shimmer|metallic|satin|glitter/.test(f) ? "shimmer" : "matte",
        },
      }));
    }
  }, [incomingShade]);

  // Update suggested shades smoothly when season changes
  useEffect(() => {
    if (!season) return;
    setLook((prev) => ({
      ...prev,
      lips: { ...prev.lips, hex: SEASONS[season].lipstick[0].hex, name: SEASONS[season].lipstick[0].name, linerHex: SEASONS[season].lipstick[0].hex },
      blush: { ...prev.blush, hex: SEASONS[season].blush[0].hex, name: SEASONS[season].blush[0].name },
      eyeshadow: { ...prev.eyeshadow, hex: SEASONS[season].eyeshadow[0].hex, name: SEASONS[season].eyeshadow[0].name },
    }));
  }, [season]);

  const drawFrame = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      source: HTMLCanvasElement | HTMLVideoElement,
      screenLm: LM | null,
      w: number,
      h: number,
      mirror: boolean,
      lighting: LightingSample
    ) => {
      // 1. Draw the base camera/photo frame into screen space (identity transform afterwards)
      ctx.save();
      if (mirror) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(source, 0, 0, w, h);
      ctx.restore();

      // 2. Paint makeup in pure screen coordinates (zero double-flip or mirror mismatch)
      if (screenLm) {
        if (compareRef.current.on) {
          const splitX = (compareRef.current.pct / 100) * w;
          ctx.save();
          ctx.beginPath();
          ctx.rect(splitX, 0, w - splitX, h);
          ctx.clip();
          paintFullMakeup(ctx, screenLm, w, h, lookRef.current, lighting);
          ctx.restore();
        } else {
          paintFullMakeup(ctx, screenLm, w, h, lookRef.current, lighting);
        }
      }

      if (compareRef.current.on) {
        const lineX = (compareRef.current.pct / 100) * w;
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.95)";
        ctx.lineWidth = Math.max(2, w * 0.003);
        ctx.beginPath();
        ctx.moveTo(lineX, 0);
        ctx.lineTo(lineX, h);
        ctx.stroke();
        ctx.restore();
      }
    },
    []
  );

  const renderPhoto = useCallback(() => {
    const p = photoRef.current;
    const c = canvasRef.current;
    if (!p || !c) return;
    c.width = p.canvas.width;
    c.height = p.canvas.height;
    const ctx = c.getContext("2d")!;
    drawFrame(ctx, p.canvas, p.lm, c.width, c.height, false, p.lighting);
  }, [drawFrame]);

  useEffect(() => {
    lookRef.current = look;
    compareRef.current = { on: compareOn, pct: splitPct };
    if (photoMode) renderPhoto();
  }, [look, compareOn, splitPct, photoMode, renderPhoto]);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    smootherRef.current.reset();
    setRunning(false);
  }, []);
  useEffect(() => stop, [stop]);

  async function onUploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    stop();
    setPhotoMode(false);
    setError(null);
    setStatus("Analysing selfie in your browser…");
    try {
      const url = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = url;
      });
      const scale = Math.min(1, 880 / Math.max(img.naturalWidth, img.naturalHeight));
      const off = document.createElement("canvas");
      off.width = Math.round(img.naturalWidth * scale);
      off.height = Math.round(img.naturalHeight * scale);
      const offCtx = off.getContext("2d", { willReadFrequently: true })!;
      offCtx.drawImage(img, 0, 0, off.width, off.height);
      URL.revokeObjectURL(url);
      const m = await analyzeImage(off);
      const lm = m.landmarks as unknown as LM;
      const lighting = sampleFaceLighting(offCtx, lm, off.width, off.height);
      photoRef.current = { canvas: off, lm, lighting };
      setPhotoMode(true);
      setFaceFound(true);
      setStatus(null);
      requestAnimationFrame(renderPhoto);
    } catch (err) {
      setStatus(null);
      setError(
        err instanceof NoFaceError
          ? err.message
          : "The face tracking model couldn't load on this photo. Check your connection and try a clear, front-facing selfie."
      );
    }
  }

  async function start() {
    setPhotoMode(false);
    setError(null);
    setStatus("Loading 478-point face tracking…");
    try {
      const landmarker = await getLandmarker("VIDEO");
      const mobile = typeof window !== "undefined" && window.innerWidth < 768;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: mobile ? 640 : 860 }, height: { ideal: mobile ? 480 : 640 } },
        audio: false,
      });
      streamRef.current = stream;
      smootherRef.current.reset();
      frameCountRef.current = 0;
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      setRunning(true);
      setStatus(null);
      let lastTime = -1;
      const loop = () => {
        const c = canvasRef.current;
        if (!c || !streamRef.current) return;
        if (v.videoWidth && v.currentTime !== lastTime) {
          lastTime = v.currentTime;
          if (c.width !== v.videoWidth || c.height !== v.videoHeight) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
          }
          const ctx = c.getContext("2d", { willReadFrequently: true })!;
          const rawNow = Math.round(performance.now());
          const now = rawNow > lastDetectTsRef.current ? rawNow : lastDetectTsRef.current + 1;
          lastDetectTsRef.current = now;
          const res = landmarker.detectForVideo(v, now);
          const rawLm = (res.faceLandmarks?.[0] as unknown as LM) ?? null;
          setFaceFound(Boolean(rawLm));

          // Convert landmarks to mirrored screen coordinates ONCE, then smooth with One Euro Filter
          const mirroredLm = rawLm ? rawLm.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z })) : null;
          const screenLm = mirroredLm ? smootherRef.current.smooth(mirroredLm, now) : null;

          // Sample room lighting every 12 frames in matching screen coordinates
          if (screenLm && frameCountRef.current % 12 === 0) {
            ctx.save();
            ctx.translate(c.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(v, 0, 0, c.width, c.height);
            ctx.restore();
            lightingRef.current = sampleFaceLighting(ctx, screenLm, c.width, c.height);
          }
          frameCountRef.current++;

          drawFrame(ctx, v, screenLm, c.width, c.height, true, lightingRef.current);
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch (e) {
      stop();
      setStatus(null);
      setError(
        (e as Error)?.name === "NotAllowedError"
          ? "Camera permission was blocked. Allow camera access in your browser, or upload a selfie instead."
          : "The face tracking model or camera couldn't load right now. Check your connection and try again, or upload a selfie."
      );
    }
  }

  function applyPreset(preset: PresetId) {
    setActivePreset(preset);
    setLook(buildPresetLook(preset, season, tone, dbFoundations[0]));
  }

  function updateLook(updater: (prev: MakeupState) => MakeupState) {
    setActivePreset(null);
    setLook(updater);
  }

  async function saveLook() {
    if (!user) return setSaved("Log in to save looks to My Glow.");
    setSaved("Saving…");
    try {
      const activeParts = [
        look.foundation.alpha > 0 ? `Base: ${look.foundation.name}` : null,
        look.blush.alpha > 0 ? `Blush: ${look.blush.name}` : null,
        look.eyeshadow.alpha > 0 ? `Eyes: ${look.eyeshadow.name}` : null,
        look.lips.alpha > 0 ? `Lips: ${look.lips.name} (${look.lips.finish})` : null,
      ].filter(Boolean);
      const label = activeParts.length ? `Try-On: ${activeParts.slice(0, 3).join(" · ")}` : "Custom Virtual Try-On Look";
      await api("/api/saved", {
        method: "POST",
        body: JSON.stringify({
          kind: "look",
          source: "look",
          label: label.slice(0, 160),
          data: {
            lip: look.lips.hex,
            lipName: `${look.lips.name} (${look.lips.finish}${look.lips.liner ? " + liner" : ""})`,
            blush: look.blush.hex,
            blushName: look.blush.name,
            foundation: look.foundation.hex,
            foundationName: look.foundation.name,
            eyeshadow: look.eyeshadow.hex,
            eyeshadowName: `${look.eyeshadow.name} (${look.eyeshadow.finish})`,
            season: season ?? null,
            undertone: tone?.undertone ?? null,
          },
        }),
      });
      setSaved("Look saved to My Glow!");
    } catch (e) {
      setSaved((e as Error).message);
    }
  }

  if (consent === null) return <div className="skeleton h-72" />;
  if (!consent) return <ConsentScreen onAccept={give} purpose="show the live virtual makeup try-on in your browser" />;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      {/* Left: Live / Photo Mirror */}
      <div className="card overflow-hidden p-4">
        {previewShade && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-light bg-blush/55 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 shrink-0 rounded-full border-2 border-white shadow-sm" style={{ background: previewShade.hex }} />
              <div>
                <p className="font-semibold text-cocoa">
                  {previewShade.brand} · {previewShade.shade_name}
                  {previewShade.product ? <span className="font-normal text-cocoa-soft"> ({previewShade.product})</span> : null}
                </p>
                <p className="text-[11px] text-cocoa-soft">Approximate shade preview. Real colour may differ by screen, lighting and finish.</p>
              </div>
            </div>
            <button type="button" onClick={() => setPreviewShade(null)} className="text-[11px] font-medium text-rose hover:underline">
              Dismiss
            </button>
          </div>
        )}
        <div className={`relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-blush via-cream to-rose-light/60 ${running ? "ring-2 ring-rose/50" : ""}`}>
          <span className="animate-sparkle pointer-events-none absolute right-4 top-3 z-10 text-rose/60" aria-hidden>✦</span>
          <video ref={videoRef} playsInline muted className="hidden" />
          <canvas ref={canvasRef} className={`h-full w-full object-contain ${running || photoMode ? "" : "hidden"}`} aria-label="Realistic virtual makeup try-on preview" />

          {compareOn && (running || photoMode) && (
            <>
              <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-cocoa shadow">
                Before
              </span>
              <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-rose px-3 py-1 text-[11px] font-medium text-white shadow">
                After
              </span>
            </>
          )}

          {!running && !photoMode && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <span className="animate-bob rounded-full bg-white/90 px-4 py-1 text-xs font-medium text-rose shadow-soft">Natural AR Beauty Mirror ✦</span>
              <p className="max-w-sm text-sm text-cocoa-soft">
                Soft, skin-texture-preserving virtual makeup powered by 478-point browser tracking. Photos never leave your device.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button type="button" onClick={start} className="btn-primary" disabled={Boolean(status)}>
                  <CameraIcon width={18} height={18} /> {status ?? "Live camera"}
                </button>
                <label className={`btn-ghost cursor-pointer ${status ? "pointer-events-none opacity-50" : ""}`}>
                  <UploadIcon width={18} height={18} /> Upload selfie
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onUploadPhoto} />
                </label>
              </div>
            </div>
          )}

          {running && !faceFound && (
            <p className="absolute inset-x-0 top-3 text-center text-xs font-medium text-white drop-shadow">
              Face not detected yet — face the light directly for best tracking…
            </p>
          )}
        </div>

        {/* Mirror action bar */}
        {(running || photoMode) && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {running && (
                <button type="button" onClick={stop} className="btn-ghost btn-sm">
                  Stop camera
                </button>
              )}
              {photoMode && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoMode(false);
                      photoRef.current = null;
                    }}
                    className="btn-ghost btn-sm"
                  >
                    Clear photo
                  </button>
                  <label className="btn-soft btn-sm cursor-pointer">
                    Try another photo
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onUploadPhoto} />
                  </label>
                </>
              )}
              <button
                type="button"
                onClick={() => setCompareOn((c) => !c)}
                className={`btn-sm ml-auto rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  compareOn ? "border-rose bg-rose text-white" : "border-rose-light bg-white text-rose hover:bg-blush"
                }`}
                aria-pressed={compareOn}
              >
                {compareOn ? "✓ Before / After on" : "Before / After"}
              </button>
            </div>

            {compareOn && (
              <label className="block text-xs text-cocoa-soft">
                Drag split line ({splitPct}%)
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={splitPct}
                  onChange={(e) => setSplitPct(Number(e.target.value))}
                  className="mt-1 w-full accent-[#AD456F]"
                  aria-label="Before and after split slider"
                />
              </label>
            )}
          </div>
        )}

        {error && (
          <div className="mt-3">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
        <p className="mt-3 text-xs text-cocoa-soft">
          100% in-browser with lighting adaptation and One Euro landmark smoothing. Virtual colours are an estimate and vary with real formulas and lighting.
        </p>
      </div>

      {/* Right: Presets, Soft Glow & Category Controls */}
      <div className="card card-pad flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow">Makeup Palette</p>
            {(season || tone) && (
              <p className="text-xs text-cocoa-soft">
                Suggested for {[season, tone?.undertone ? `${tone.undertone} undertone` : null].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <div className="flex gap-1.5">
            <button type="button" className="btn-ghost btn-sm" onClick={() => applyPreset("natural")}>
              Reset
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setActivePreset(null);
                setLook((prev) => makeBareLook(prev));
              }}
            >
              Bare face
            </button>
          </div>
        </div>

        {/* One-tap Realistic Presets */}
        <div className="space-y-2 rounded-2xl border border-rose-light/60 bg-cream/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-cocoa-soft">One-tap looks</span>
            <div className="flex gap-1.5">
              {(
                [
                  ["natural", "Natural"],
                  ["soft_glam", "Soft Glam"],
                  ["glam", "Glam"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyPreset(id)}
                  className={activePreset === id ? "chip-on py-1 px-3 text-xs" : "chip-off py-1 px-3 text-xs"}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Soft Glow toggle (no face reshaping) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-light/50 pt-2.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-cocoa">
              <input
                type="checkbox"
                checked={look.softGlow.enabled}
                onChange={(e) => updateLook((prev) => ({ ...prev, softGlow: { ...prev.softGlow, enabled: e.target.checked } }))}
                className="h-3.5 w-3.5 accent-[#AD456F]"
              />
              <span className="font-medium">Soft Glow filter</span>
              <span className="text-[11px] text-cocoa-soft">(skin glow only · no reshaping)</span>
            </label>
            {look.softGlow.enabled && (
              <input
                type="range"
                min={10}
                max={65}
                value={Math.round(look.softGlow.alpha * 100)}
                onChange={(e) => updateLook((prev) => ({ ...prev, softGlow: { ...prev.softGlow, alpha: Number(e.target.value) / 100 } }))}
                className="w-24 accent-[#AD456F]"
                aria-label="Soft Glow intensity"
              />
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Makeup categories">
          {(
            [
              ["face", "Face"],
              ["cheeks", "Cheeks"],
              ["eyes", "Eyes"],
              ["brows", "Brows"],
              ["lips", "Lips"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={cat === id}
              onClick={() => setCat(id)}
              className={cat === id ? "tab-on text-xs px-3.5 py-1.5" : "tab-off border border-rose-light/60 bg-cream/60 text-xs px-3.5 py-1.5"}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Category Panels */}
        <div className="max-h-[380px] space-y-4 overflow-y-auto pr-1">
          {cat === "face" && (
            <>
              <div className="space-y-3 rounded-2xl bg-cream/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="label mb-0">
                    Foundation {dbFoundations.length > 0 && <span className="normal-case tracking-normal text-rose">· shades DB</span>}
                  </p>
                  <span className="text-xs text-cocoa-soft">{Math.round(look.foundation.alpha * 100)}%</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {foundationList.map((s) => (
                    <SwatchDot
                      key={s.hex + s.name}
                      name={s.name}
                      hex={s.hex}
                      size={32}
                      active={look.foundation.hex.toLowerCase() === s.hex.toLowerCase()}
                      onClick={() => updateLook((prev) => ({ ...prev, foundation: { ...prev.foundation, hex: s.hex, name: s.name, alpha: Math.max(0.2, prev.foundation.alpha) } }))}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={Math.round(look.foundation.alpha * 100)}
                  onChange={(e) => updateLook((prev) => ({ ...prev, foundation: { ...prev.foundation, alpha: Number(e.target.value) / 100 } }))}
                  className="w-full accent-[#AD456F]"
                  aria-label="Foundation coverage"
                />
                <div className="flex flex-wrap gap-1.5">
                  {(["natural", "matte", "dewy"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => updateLook((prev) => ({ ...prev, foundation: { ...prev.foundation, finish: f } }))}
                      className={look.foundation.finish === f ? "chip-on py-1 px-3 text-xs capitalize" : "chip-off py-1 px-3 text-xs capitalize"}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 rounded-2xl bg-cream/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="label mb-0">Under-eye Concealer</p>
                  <span className="text-xs text-cocoa-soft">{Math.round(look.concealer.alpha * 100)}%</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {CONCEALER_SHADES.map((s) => (
                    <SwatchDot
                      key={s.hex + s.name}
                      {...s}
                      size={30}
                      active={look.concealer.hex === s.hex}
                      onClick={() => updateLook((prev) => ({ ...prev, concealer: { ...prev.concealer, hex: s.hex, name: s.name, alpha: Math.max(0.18, prev.concealer.alpha) } }))}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={70}
                  value={Math.round(look.concealer.alpha * 100)}
                  onChange={(e) => updateLook((prev) => ({ ...prev, concealer: { ...prev.concealer, alpha: Number(e.target.value) / 100 } }))}
                  className="w-full accent-[#AD456F]"
                  aria-label="Concealer intensity"
                />
              </div>

              <div className="space-y-2.5 rounded-2xl bg-cream/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="label mb-0">Soft Contour</p>
                  <span className="text-xs text-cocoa-soft">{Math.round(look.contour.alpha * 100)}%</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {CONTOUR_SHADES.map((s) => (
                    <SwatchDot
                      key={s.hex + s.name}
                      {...s}
                      size={30}
                      active={look.contour.hex === s.hex}
                      onClick={() => updateLook((prev) => ({ ...prev, contour: { ...prev.contour, hex: s.hex, name: s.name, alpha: Math.max(0.16, prev.contour.alpha) } }))}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={65}
                  value={Math.round(look.contour.alpha * 100)}
                  onChange={(e) => updateLook((prev) => ({ ...prev, contour: { ...prev.contour, alpha: Number(e.target.value) / 100 } }))}
                  className="w-full accent-[#AD456F]"
                  aria-label="Contour intensity"
                />
              </div>

              <div className="space-y-2.5 rounded-2xl bg-cream/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="label mb-0">Highlighter Glow</p>
                  <span className="text-xs text-cocoa-soft">{Math.round(look.highlighter.alpha * 100)}%</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {HIGHLIGHT_SHADES.map((s) => (
                    <SwatchDot
                      key={s.hex + s.name}
                      {...s}
                      size={30}
                      active={look.highlighter.hex === s.hex}
                      onClick={() => updateLook((prev) => ({ ...prev, highlighter: { ...prev.highlighter, hex: s.hex, name: s.name, alpha: Math.max(0.2, prev.highlighter.alpha) } }))}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={70}
                  value={Math.round(look.highlighter.alpha * 100)}
                  onChange={(e) => updateLook((prev) => ({ ...prev, highlighter: { ...prev.highlighter, alpha: Number(e.target.value) / 100 } }))}
                  className="w-full accent-[#AD456F]"
                  aria-label="Highlighter intensity"
                />
              </div>
            </>
          )}

          {cat === "cheeks" && (
            <div className="space-y-3 rounded-2xl bg-cream/70 p-4">
              <div className="flex items-center justify-between">
                <p className="label mb-0">Blush {season && <span className="normal-case tracking-normal text-rose">· {season}</span>}</p>
                <span className="text-xs text-cocoa-soft">{Math.round(look.blush.alpha * 100)}%</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {blushList.map((s) => (
                  <SwatchDot
                    key={s.hex + s.name}
                    {...s}
                    size={34}
                    active={look.blush.hex.toLowerCase() === s.hex.toLowerCase()}
                    onClick={() => updateLook((prev) => ({ ...prev, blush: { ...prev.blush, hex: s.hex, name: s.name, alpha: Math.max(0.22, prev.blush.alpha) } }))}
                  />
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={70}
                value={Math.round(look.blush.alpha * 100)}
                onChange={(e) => updateLook((prev) => ({ ...prev, blush: { ...prev.blush, alpha: Number(e.target.value) / 100 } }))}
                className="w-full accent-[#AD456F]"
                aria-label="Blush intensity"
              />
              <div className="flex gap-1.5">
                {(["matte", "shimmer"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => updateLook((prev) => ({ ...prev, blush: { ...prev.blush, finish: f } }))}
                    className={look.blush.finish === f ? "chip-on py-1 px-3 text-xs capitalize" : "chip-off py-1 px-3 text-xs capitalize"}
                  >
                    {f} finish
                  </button>
                ))}
              </div>
            </div>
          )}

          {cat === "eyes" && (
            <>
              <div className="space-y-3 rounded-2xl bg-cream/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="label mb-0">Eyeshadow {season && <span className="normal-case tracking-normal text-rose">· {season}</span>}</p>
                  <span className="text-xs text-cocoa-soft">{Math.round(look.eyeshadow.alpha * 100)}%</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {shadowList.map((s) => (
                    <SwatchDot
                      key={s.hex + s.name}
                      {...s}
                      size={32}
                      active={look.eyeshadow.hex.toLowerCase() === s.hex.toLowerCase()}
                      onClick={() => updateLook((prev) => ({ ...prev, eyeshadow: { ...prev.eyeshadow, hex: s.hex, name: s.name, alpha: Math.max(0.22, prev.eyeshadow.alpha) } }))}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={Math.round(look.eyeshadow.alpha * 100)}
                  onChange={(e) => updateLook((prev) => ({ ...prev, eyeshadow: { ...prev.eyeshadow, alpha: Number(e.target.value) / 100 } }))}
                  className="w-full accent-[#AD456F]"
                  aria-label="Eyeshadow intensity"
                />
                <div className="flex gap-1.5">
                  {(["matte", "shimmer"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => updateLook((prev) => ({ ...prev, eyeshadow: { ...prev.eyeshadow, finish: f } }))}
                      className={look.eyeshadow.finish === f ? "chip-on py-1 px-3 text-xs capitalize" : "chip-off py-1 px-3 text-xs capitalize"}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl bg-cream/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="label mb-0">Eyeliner</p>
                  <span className="text-xs text-cocoa-soft">{Math.round(look.eyeliner.alpha * 100)}%</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {LINER_SHADES.map((s) => (
                    <SwatchDot
                      key={s.hex + s.name}
                      {...s}
                      size={30}
                      active={look.eyeliner.hex === s.hex}
                      onClick={() => updateLook((prev) => ({ ...prev, eyeliner: { ...prev.eyeliner, hex: s.hex, name: s.name, alpha: Math.max(0.25, prev.eyeliner.alpha) } }))}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={Math.round(look.eyeliner.alpha * 100)}
                  onChange={(e) => updateLook((prev) => ({ ...prev, eyeliner: { ...prev.eyeliner, alpha: Number(e.target.value) / 100 } }))}
                  className="w-full accent-[#AD456F]"
                  aria-label="Eyeliner intensity"
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateLook((prev) => ({ ...prev, eyeliner: { ...prev.eyeliner, wing: false } }))}
                    className={!look.eyeliner.wing ? "chip-on py-1 px-3 text-xs" : "chip-off py-1 px-3 text-xs"}
                  >
                    Thin line
                  </button>
                  <button
                    type="button"
                    onClick={() => updateLook((prev) => ({ ...prev, eyeliner: { ...prev.eyeliner, wing: true } }))}
                    className={look.eyeliner.wing ? "chip-on py-1 px-3 text-xs" : "chip-off py-1 px-3 text-xs"}
                  >
                    Small wing
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl bg-cream/70 p-4">
                <div className="flex items-center justify-between">
                  <p className="label mb-0">Mascara &amp; Lash Lift</p>
                  <span className="text-xs text-cocoa-soft">{Math.round(look.mascara.alpha * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={Math.round(look.mascara.alpha * 100)}
                  onChange={(e) => updateLook((prev) => ({ ...prev, mascara: { alpha: Number(e.target.value) / 100 } }))}
                  className="w-full accent-[#AD456F]"
                  aria-label="Mascara lash effect intensity"
                />
              </div>
            </>
          )}

          {cat === "brows" && (
            <div className="space-y-3 rounded-2xl bg-cream/70 p-4">
              <div className="flex items-center justify-between">
                <p className="label mb-0">Eyebrow Hair-Stroke Fill</p>
                <span className="text-xs text-cocoa-soft">{Math.round(look.brows.alpha * 100)}%</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {BROW_SHADES.map((s) => (
                  <SwatchDot
                    key={s.hex + s.name}
                    {...s}
                    size={34}
                    active={look.brows.hex === s.hex}
                    onClick={() => updateLook((prev) => ({ ...prev, brows: { ...prev.brows, hex: s.hex, name: s.name, alpha: Math.max(0.2, prev.brows.alpha) } }))}
                  />
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={65}
                value={Math.round(look.brows.alpha * 100)}
                onChange={(e) => updateLook((prev) => ({ ...prev, brows: { ...prev.brows, alpha: Number(e.target.value) / 100 } }))}
                className="w-full accent-[#AD456F]"
                aria-label="Eyebrow fill intensity"
              />
            </div>
          )}

          {cat === "lips" && (
            <div className="space-y-3 rounded-2xl bg-cream/70 p-4">
              <div className="flex items-center justify-between">
                <p className="label mb-0">Lipstick &amp; Gloss {season && <span className="normal-case tracking-normal text-rose">· {season}</span>}</p>
                <span className="text-xs text-cocoa-soft">{Math.round(look.lips.alpha * 100)}%</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {lipsList.map((s) => (
                  <SwatchDot
                    key={s.hex + s.name}
                    {...s}
                    size={34}
                    active={look.lips.hex.toLowerCase() === s.hex.toLowerCase()}
                    onClick={() => updateLook((prev) => ({ ...prev, lips: { ...prev.lips, hex: s.hex, name: s.name, linerHex: s.hex, alpha: Math.max(0.32, prev.lips.alpha) } }))}
                  />
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={85}
                value={Math.round(look.lips.alpha * 100)}
                onChange={(e) => updateLook((prev) => ({ ...prev, lips: { ...prev.lips, alpha: Number(e.target.value) / 100 } }))}
                className="w-full accent-[#AD456F]"
                aria-label="Lip colour intensity"
              />
              <div className="flex flex-wrap gap-1.5">
                {(["matte", "glossy"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => updateLook((prev) => ({ ...prev, lips: { ...prev.lips, finish: f } }))}
                    className={look.lips.finish === f ? "chip-on py-1 px-3 text-xs capitalize" : "chip-off py-1 px-3 text-xs capitalize"}
                  >
                    {f}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => updateLook((prev) => ({ ...prev, lips: { ...prev.lips, liner: !prev.lips.liner } }))}
                  className={look.lips.liner ? "chip-on py-1 px-3 text-xs" : "chip-off py-1 px-3 text-xs"}
                  aria-pressed={look.lips.liner}
                >
                  {look.lips.liner ? "✓ Soft lip liner" : "+ Lip liner"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Save look CTA */}
        <div className="mt-auto space-y-2 border-t border-rose-light/50 pt-4">
          <button type="button" className="btn-primary w-full" onClick={saveLook}>
            Save this look to My Glow
          </button>
          {saved && <p className="text-center text-xs text-cocoa-soft">{saved}</p>}
        </div>
      </div>
    </div>
  );
}
