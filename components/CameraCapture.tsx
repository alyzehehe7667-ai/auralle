"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CameraIcon, UploadIcon } from "./icons";
import { Notice } from "./ui";

const MAX_SIDE = 1024;

/** Draws a source onto a new canvas, downscaled so the longest side ≤ 1024px. */
function toCanvas(src: CanvasImageSource, w: number, h: number, mirror: boolean) {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  if (mirror) {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export function CameraCapture({ onCapture }: { onCapture: (canvas: HTMLCanvasElement) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [mode, setMode] = useState<"choose" | "camera">("choose");
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  async function startCamera() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Your browser doesn't support camera access here. Upload a photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      streamRef.current = stream;
      setMode("camera");
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setError("We couldn't open your camera. Check the browser permission, or upload a photo instead.");
    }
  }

  function capture() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = toCanvas(v, v.videoWidth, v.videoHeight, true);
    stop();
    onCapture(c);
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) {
      setError("Please choose a JPEG, PNG or WebP photo.");
      return;
    }
    if (file.size > 15_000_000) {
      setError("That photo is very large. Please choose one under 15 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      onCapture(toCanvas(img, img.naturalWidth, img.naturalHeight, false));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError("We couldn't read that image. Try a different photo.");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  return (
    <div className="space-y-4">
      {mode === "camera" ? (
        <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-[2rem] bg-cocoa shadow-soft">
          <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          {/* pulsing face guide & scanning beam */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="animate-glow-ring h-[68%] w-[62%] rounded-[50%] border-2 border-dashed border-white/85 shadow-[0_0_0_999px_rgba(73,51,59,0.35)]" />
            <div className="animate-scan-beam absolute inset-x-10 top-16 h-0.5 rounded-full bg-white/80" />
          </div>
          <p className="absolute inset-x-0 top-4 text-center text-xs font-medium text-white">Fit your face in the oval · face a window</p>
          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-3">
            <button onClick={() => { stop(); setMode("choose"); }} className="btn btn-sm bg-white/90 text-cocoa">Cancel</button>
            <button onClick={capture} className="btn-primary" aria-label="Take photo"><CameraIcon width={18} height={18} /> Capture</button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <button onClick={startCamera} className="card group flex flex-col items-center gap-3 p-8 text-center transition hover:-translate-y-1 hover:shadow-glow">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose text-white"><CameraIcon /></span>
            <span className="font-display text-xl">Use my camera</span>
            <span className="text-xs text-cocoa-soft">Take a selfie right now</span>
          </button>
          <label className="card group flex cursor-pointer flex-col items-center gap-3 p-8 text-center transition hover:-translate-y-1 hover:shadow-glow">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blush text-rose"><UploadIcon /></span>
            <span className="font-display text-xl">Upload a photo</span>
            <span className="text-xs text-cocoa-soft">Front-facing, no filters</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} />
          </label>
        </div>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <ul className="grid gap-2 text-xs text-cocoa-soft sm:grid-cols-3">
        <li className="rounded-2xl bg-white/70 px-3 py-2.5">☀️ Natural daylight, facing a window</li>
        <li className="rounded-2xl bg-white/70 px-3 py-2.5">🧴 Bare skin, no filters or makeup</li>
        <li className="rounded-2xl bg-white/70 px-3 py-2.5">📐 Look straight, hair off your face</li>
      </ul>
    </div>
  );
}
