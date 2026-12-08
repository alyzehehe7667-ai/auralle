"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { analyzeImage, getLandmarker, LIPS_INNER, LIPS_OUTER, NoFaceError, zoneCenter } from "@/lib/face-analysis";
import { hexToRgb } from "@/lib/color";
import { SEASONS, type Season } from "@/lib/beauty-data";
import { ConsentScreen, useProcessingConsent } from "@/components/ConsentGate";
import { Notice, SwatchDot } from "@/components/ui";
import { CameraIcon, UploadIcon } from "@/components/icons";
import { useUser } from "@/components/UserProvider";
import { api } from "@/lib/client";

const ALL_LIPS = (Object.keys(SEASONS) as Season[]).flatMap((s) => SEASONS[s].lipstick.map((x) => ({ ...x, season: s })));
const ALL_BLUSH = (Object.keys(SEASONS) as Season[]).flatMap((s) => SEASONS[s].blush.map((x) => ({ ...x, season: s })));

/** Live & photo virtual try-on for lipstick and blush (runs entirely in the browser). */
export function TryOn({ season }: { season: Season | null }) {
  const { consent, give } = useProcessingConsent();
  const { user } = useUser();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const photoRef = useRef<{ canvas: HTMLCanvasElement; lm: LM } | null>(null);
  const settings = useRef({ lip: "", blush: "", lipAlpha: 0.55, blushAlpha: 0.35 });
  const [running, setRunning] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [faceFound, setFaceFound] = useState(true);
  const lips = season ? SEASONS[season].lipstick : ALL_LIPS;
  const blushes = season ? SEASONS[season].blush : ALL_BLUSH;
  const [lip, setLip] = useState(lips[0]);
  const [blush, setBlush] = useState(blushes[0]);
  const [lipAlpha, setLipAlpha] = useState(55);
  const [blushAlpha, setBlushAlpha] = useState(35);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (!season) return;
    setLip(SEASONS[season].lipstick[0]);
    setBlush(SEASONS[season].blush[0]);
  }, [season]);

  const renderPhoto = useCallback(() => {
    const p = photoRef.current;
    const c = canvasRef.current;
    if (!p || !c) return;
    c.width = p.canvas.width;
    c.height = p.canvas.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(p.canvas, 0, 0);
    paint(ctx, p.lm, c.width, c.height, settings.current);
  }, []);

  useEffect(() => {
    settings.current = { lip: lip?.hex ?? "", blush: blush?.hex ?? "", lipAlpha: lipAlpha / 100, blushAlpha: blushAlpha / 100 };
    if (photoMode) renderPhoto();
  }, [lip, blush, lipAlpha, blushAlpha, photoMode, renderPhoto]);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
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
    setStatus("Analysing photo…");
    try {
      const url = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const scale = Math.min(1, 960 / Math.max(img.naturalWidth, img.naturalHeight));
      const off = document.createElement("canvas");
      off.width = Math.round(img.naturalWidth * scale);
      off.height = Math.round(img.naturalHeight * scale);
      off.getContext("2d")!.drawImage(img, 0, 0, off.width, off.height);
      URL.revokeObjectURL(url);
      const m = await analyzeImage(off);
      photoRef.current = { canvas: off, lm: m.landmarks as unknown as LM };
      setPhotoMode(true);
      setFaceFound(true);
      setStatus(null);
      requestAnimationFrame(renderPhoto);
    } catch (err) {
      setStatus(null);
      setError(err instanceof NoFaceError ? err.message : "Could not load face tracking on this photo. Try a clear front-facing selfie.");
    }
  }

  async function start() {
    setPhotoMode(false);
    setError(null);
    setStatus("Loading face tracking…");
    try {
      const landmarker = await getLandmarker("VIDEO");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
      streamRef.current = stream;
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
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          const ctx = c.getContext("2d")!;
          ctx.save();
          ctx.translate(c.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(v, 0, 0, c.width, c.height);
          const res = landmarker.detectForVideo(v, performance.now());
          const lm = res.faceLandmarks?.[0];
          setFaceFound(Boolean(lm));
          if (lm) paint(ctx, lm, c.width, c.height, settings.current);
          ctx.restore();
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch (e) {
      stop();
      setStatus(null);
      setError(
        (e as Error)?.name === "NotAllowedError"
          ? "Camera permission was blocked. Allow camera access in your browser to use the try-on."
          : "The try-on couldn't start — the face tracking model or camera isn't available. Check your connection and camera, then try again."
      );
    }
  }

  async function saveLook() {
    if (!user) return setSaved("Log in to save looks.");
    try {
      await api("/api/saved", {
        method: "POST",
        body: JSON.stringify({ kind: "look", source: "look", label: `Try-on: ${lip.name} lips + ${blush.name} blush`, data: { lip: lip.hex, lipName: lip.name, blush: blush.hex, blushName: blush.name, season: season ?? null } }),
      });
      setSaved("Look saved to My Glow.");
    } catch (e) {
      setSaved((e as Error).message);
    }
  }

  if (consent === null) return <div className="skeleton h-72" />;
  if (!consent) return <ConsentScreen onAccept={give} purpose="show the live lipstick and blush try-on" />;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="card overflow-hidden p-4">
        <div className={`relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-blush via-cream to-rose-light/60 ${running ? "ring-2 ring-rose/50" : ""}`}>
          <span className="animate-sparkle pointer-events-none absolute right-4 top-3 z-10 text-rose/60" aria-hidden>✦</span>
          <video ref={videoRef} playsInline muted className="hidden" />
          <canvas ref={canvasRef} className={`h-full w-full object-contain ${running || photoMode ? "" : "hidden"}`} aria-label="Virtual try-on preview" />
          {!running && !photoMode && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <span className="animate-bob rounded-full bg-white/90 px-4 py-1 text-xs font-medium text-rose shadow-soft">Virtual Mirror ✦</span>
              <p className="max-w-xs text-sm text-cocoa-soft">See lipstick and blush shades on your face live or on a selfie. Nothing is recorded or uploaded.</p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button onClick={start} className="btn-primary" disabled={Boolean(status)}><CameraIcon width={18} height={18} /> {status ?? "Live camera"}</button>
                <label className={`btn-ghost cursor-pointer ${status ? "pointer-events-none opacity-50" : ""}`}>
                  <UploadIcon width={18} height={18} /> Upload selfie
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onUploadPhoto} />
                </label>
              </div>
            </div>
          )}
          {running && !faceFound && <p className="absolute inset-x-0 top-3 text-center text-xs font-medium text-white drop-shadow">Looking for your face…</p>}
        </div>
        {(running || photoMode) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {running && <button onClick={stop} className="btn-ghost btn-sm">Stop camera</button>}
            {photoMode && (
              <>
                <button onClick={() => { setPhotoMode(false); photoRef.current = null; }} className="btn-ghost btn-sm">Clear photo</button>
                <label className="btn-soft btn-sm cursor-pointer">Try another photo<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onUploadPhoto} /></label>
              </>
            )}
          </div>
        )}
        {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
        <p className="mt-3 text-xs text-cocoa-soft">Virtual colour is an approximation — real products look different depending on formula, finish and lighting.</p>
      </div>
      <div className="card card-pad space-y-6">
        <div>
          <p className="label">Lipstick {season && <span className="normal-case tracking-normal text-rose">· {season} picks</span>}</p>
          <div className="flex flex-wrap gap-3">{lips.map((s) => <SwatchDot key={s.hex + s.name} {...s} size={38} active={lip?.hex === s.hex} onClick={() => setLip(s)} />)}</div>
          <label className="mt-3 block text-xs text-cocoa-soft">Intensity {lipAlpha}%
            <input type="range" min={10} max={90} value={lipAlpha} onChange={(e) => setLipAlpha(Number(e.target.value))} className="mt-1 w-full accent-[#AD456F]" />
          </label>
        </div>
        <div>
          <p className="label">Blush</p>
          <div className="flex flex-wrap gap-3">{blushes.map((s) => <SwatchDot key={s.hex + s.name} {...s} size={38} active={blush?.hex === s.hex} onClick={() => setBlush(s)} />)}</div>
          <label className="mt-3 block text-xs text-cocoa-soft">Intensity {blushAlpha}%
            <input type="range" min={0} max={70} value={blushAlpha} onChange={(e) => setBlushAlpha(Number(e.target.value))} className="mt-1 w-full accent-[#AD456F]" />
          </label>
        </div>
        <button className="btn-soft w-full" onClick={saveLook}>Save this look</button>
        {saved && <p className="text-center text-xs text-cocoa-soft">{saved}</p>}
      </div>
    </div>
  );
}

type LM = { x: number; y: number }[];

function paint(ctx: CanvasRenderingContext2D, lm: LM, w: number, h: number, s: { lip: string; blush: string; lipAlpha: number; blushAlpha: number }) {
  // Blush: soft radial gradients on both cheeks
  const lr = hexToRgb(s.blush);
  if (lr && s.blushAlpha > 0) {
    const faceW = Math.hypot((lm[234].x - lm[454].x) * w, (lm[234].y - lm[454].y) * h);
    for (const zone of ["leftCheek", "rightCheek"] as const) {
      const c = zoneCenter(lm as never, zone);
      const cx = c.x * w, cy = c.y * h - faceW * 0.02;
      const r = faceW * 0.17;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(${lr[0]},${lr[1]},${lr[2]},${s.blushAlpha})`);
      g.addColorStop(1, `rgba(${lr[0]},${lr[1]},${lr[2]},0)`);
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Lips: outer contour minus inner mouth opening
  const lc = hexToRgb(s.lip);
  if (lc) {
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = `rgba(${lc[0]},${lc[1]},${lc[2]},${s.lipAlpha})`;
    ctx.filter = "blur(1.5px)";
    ctx.beginPath();
    LIPS_OUTER.forEach((i, k) => (k ? ctx.lineTo(lm[i].x * w, lm[i].y * h) : ctx.moveTo(lm[i].x * w, lm[i].y * h)));
    ctx.closePath();
    [...LIPS_INNER].reverse().forEach((i, k) => (k ? ctx.lineTo(lm[i].x * w, lm[i].y * h) : ctx.moveTo(lm[i].x * w, lm[i].y * h)));
    ctx.closePath();
    ctx.fill("evenodd");
    ctx.filter = "none";
    // a little sheen
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = `rgba(${lc[0]},${lc[1]},${lc[2]},${s.lipAlpha * 0.6})`;
    ctx.fill("evenodd");
  }
  ctx.globalCompositeOperation = "source-over";
}
