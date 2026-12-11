"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CameraCapture } from "@/components/CameraCapture";
import { ConsentScreen, useProcessingConsent } from "@/components/ConsentGate";
import { EstimateBadge, Meter, Notice } from "@/components/ui";
import { RingProgress } from "@/components/Motion";
import { ArrowIcon, BookmarkIcon, CheckIcon } from "@/components/icons";
import { useUser } from "@/components/UserProvider";
import { analyzeImage, drawFaceMap, NoFaceError, type FaceMetrics } from "@/lib/face-analysis";
import {
  ACNE_QUICK_QUESTIONS,
  ISSUE_GUIDES,
  QUIZ,
  estimateSkin,
  type IssueGuideKey,
  type QuizAnswers,
  type SkinEstimate,
} from "@/lib/skin-estimate";
import { api, localSet, type StoredScan } from "@/lib/client";

type Step = "capture" | "analyzing" | "quiz" | "results";

const LEVEL_STYLE = { low: "bg-cream text-cocoa-soft", moderate: "bg-blush text-rose", high: "bg-rose text-white" } as const;

type SephoraRecItem = {
  id: number;
  source: "products";
  name: string;
  brand: string | null;
  category: string | null;
  ingredients_text: string | null;
  price: number | null;
  currency: string | null;
  image_url: string | null;
  url: string | null;
  quantity: string | null;
  retailer: string;
  reason: string;
  matched: string[];
};

type SephoraRecResponse = {
  hasSephoraProducts: boolean;
  foundCount: number;
  slots: Record<
    "cleanser" | "serum" | "moisturizer" | "sunscreen",
    { label: string; product: SephoraRecItem | null; fallbackIngredientGuide: string }
  >;
  csvColumns: string[];
  disclaimer: string;
};

export function ScanFlow() {
  const { consent, give } = useProcessingConsent();
  const { user } = useUser();
  const [step, setStep] = useState<Step>("capture");
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [metrics, setMetrics] = useState<FaceMetrics | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [showMoreQuiz, setShowMoreQuiz] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [photoSave, setPhotoSave] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [shareWithAdmin, setShareWithAdmin] = useState(false);
  const [photoConsent, setPhotoConsent] = useState<boolean | null>(null);
  const [autoSavedOnce, setAutoSavedOnce] = useState(false);
  const mapRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!user) return;
    api<{ profile: { photo_consent: boolean } }>("/api/profile")
      .then((d) => setPhotoConsent(d.profile.photo_consent))
      .catch(() => setPhotoConsent(false));
  }, [user]);

  const estimate: SkinEstimate | null = useMemo(() => {
    if (step !== "results") return null;
    return estimateSkin(
      answers,
      metrics
        ? {
            oiliness: metrics.oiliness,
            redness: metrics.redness,
            unevenness: metrics.unevenness,
            texture: metrics.texture,
            blemishCount: metrics.blemishes.count,
            blemishZones: metrics.blemishes.zones,
          }
        : null
    );
  }, [step, answers, metrics]);

  // Keep latestScan in localStorage synced whenever estimate updates (feeds Glow Routine & Color Studio)
  useEffect(() => {
    if (!estimate) return;
    const stored: StoredScan = {
      created_at: new Date().toISOString(),
      skin_type: estimate.skinType,
      oiliness: estimate.oiliness,
      dryness: estimate.dryness,
      redness: metrics?.redness ?? null,
      unevenness: metrics?.unevenness ?? null,
      tone_hex: metrics?.tone.hex ?? null,
      lab_l: metrics?.tone.lab.L ?? null,
      lab_a: metrics?.tone.lab.a ?? null,
      lab_b: metrics?.tone.lab.b ?? null,
      ita: metrics?.tone.ita ?? null,
      undertone: metrics?.tone.undertone ?? null,
      face_shape: metrics?.faceShape ?? null,
      concerns: estimate.concerns,
    };
    localSet("latestScan", stored);
  }, [estimate, metrics]);

  async function onCapture(canvas: HTMLCanvasElement) {
    setPhoto(canvas);
    setMetrics(null);
    setAnalysisError(null);
    setSaveState("idle");
    setAutoSavedOnce(false);
    setStep("analyzing");
    try {
      const m = await analyzeImage(canvas);
      setMetrics(m);
      // Show Automatic Skin Report immediately right after the face scan!
      setStep("results");
    } catch (err) {
      setAnalysisError(
        err instanceof NoFaceError
          ? err.message
          : "The face analysis model couldn't load (check your internet connection). You can retake the photo, or continue with the questionnaire only — we won't show any photo-based results."
      );
      setStep("quiz");
    }
  }

  // Automatically save the scan report into logged-in user's scan history once when report appears
  useEffect(() => {
    if (!user || !estimate || !metrics || autoSavedOnce || saveState !== "idle") return;
    setAutoSavedOnce(true);
    setSaveState("saving");
    api("/api/scans", {
      method: "POST",
      body: JSON.stringify({
        skin_type: estimate.skinType,
        oiliness: estimate.oiliness,
        dryness: estimate.dryness,
        redness: metrics.redness,
        unevenness: metrics.unevenness,
        tone_hex: metrics.tone.hex,
        lab_l: round(metrics.tone.lab.L),
        lab_a: round(metrics.tone.lab.a),
        lab_b: round(metrics.tone.lab.b),
        ita: round(metrics.tone.ita),
        undertone: metrics.tone.undertone,
        face_shape: metrics.faceShape,
        concerns: estimate.concerns,
        questionnaire: { ...answers, blemish_count: metrics.blemishes.count, blemish_zones: metrics.blemishes.zones },
        quality: metrics.quality,
      }),
    })
      .then(() => setSaveState("saved"))
      .catch(() => setSaveState("idle"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, estimate, metrics, autoSavedOnce]);

  // Draw face map + soft blemish highlights on the results canvas
  useEffect(() => {
    if (step !== "results" || !photo || !metrics || !mapRef.current) return;
    const c = mapRef.current;
    c.width = photo.width;
    c.height = photo.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(photo, 0, 0);
    const tint = (v: number) => `rgba(173,69,111,${0.12 + (v / 100) * 0.42})`;
    drawFaceMap(
      ctx,
      metrics.landmarks,
      c.width,
      c.height,
      {
        forehead: tint(metrics.zones.forehead.shine * 400),
        nose: tint(metrics.zones.nose.shine * 400),
        leftCheek: tint(metrics.redness),
        rightCheek: tint(metrics.redness),
        chin: tint(metrics.unevenness),
      },
      metrics.blemishes.spots
    );
  }, [step, photo, metrics]);

  function updateAnswer(key: keyof QuizAnswers, val: string) {
    setAnswers((prev) => ({ ...prev, [key]: val }));
    if (saveState === "saved") setSaveState("idle");
  }

  async function saveResults() {
    if (!estimate) return;
    setSaveState("saving");
    setSaveMsg(null);
    try {
      await api("/api/scans", {
        method: "POST",
        body: JSON.stringify({
          skin_type: estimate.skinType,
          oiliness: estimate.oiliness,
          dryness: estimate.dryness,
          redness: metrics?.redness ?? null,
          unevenness: metrics?.unevenness ?? null,
          tone_hex: metrics?.tone.hex ?? null,
          lab_l: metrics ? round(metrics.tone.lab.L) : null,
          lab_a: metrics ? round(metrics.tone.lab.a) : null,
          lab_b: metrics ? round(metrics.tone.lab.b) : null,
          ita: metrics ? round(metrics.tone.ita) : null,
          undertone: metrics?.tone.undertone ?? null,
          face_shape: metrics?.faceShape ?? null,
          concerns: estimate.concerns,
          questionnaire: {
            ...answers,
            ...(metrics ? { blemish_count: metrics.blemishes.count, blemish_zones: metrics.blemishes.zones } : {}),
          },
          quality: metrics?.quality ?? {},
        }),
      });
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      setSaveMsg((err as Error).message);
    }
  }

  async function savePhoto() {
    if (!photo) return;
    setPhotoSave("saving");
    try {
      const blob: Blob = await new Promise((res, rej) => photo.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85));
      const fd = new FormData();
      fd.append("photo", new File([blob], "scan.jpg", { type: "image/jpeg" }));
      fd.append("kind", "progress");
      fd.append("note", "Saved from Skin Scan");
      fd.append("admin_consent", String(shareWithAdmin));
      const res = await fetch("/api/photos", { method: "POST", body: fd });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Upload failed");
      setPhotoSave("saved");
    } catch {
      setPhotoSave("error");
    }
  }

  function restart() {
    setStep("capture");
    setPhoto(null);
    setMetrics(null);
    setAnalysisError(null);
    setAnswers({});
    setShowMoreQuiz(false);
    setSaveState("idle");
    setPhotoSave("idle");
    setAutoSavedOnce(false);
  }

  if (consent === null) return <div className="skeleton h-80" />;
  if (!consent) return <ConsentScreen onAccept={give} purpose="run your skin scan on this device" />;

  const glowHref = estimate
    ? `/glow-routine?skinType=${encodeURIComponent(estimate.skinType)}&concerns=${encodeURIComponent(estimate.concerns.map((c) => c.key).join(","))}`
    : "/glow-routine";

  return (
    <div className="space-y-8">
      <Stepper step={step} />

      {step === "capture" && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <CameraCapture onCapture={onCapture} />
          <div className="card card-pad flex flex-col justify-between gap-6">
            <div>
              <p className="eyebrow">For the clearest skin report</p>
              <h2 className="mt-2 text-2xl font-semibold">Good light makes all the difference</h2>
              <ul className="mt-4 space-y-2.5 text-sm text-cocoa-soft">
                <li>• Face a window or soft, even daylight.</li>
                <li>• Avoid harsh overhead bulbs and phone beauty filters.</li>
                <li>• Remove glasses if you can and look straight ahead.</li>
                <li>• Bare, clean skin gives the truest tone and blemish estimate.</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-blush/70 p-4 text-xs text-cocoa-soft">
              <strong className="text-cocoa">Estimate, not a medical diagnosis:</strong> Your photo is analyzed right in this browser tab and never uploaded unless you explicitly choose to save it.
            </div>
          </div>
        </div>
      )}

      {step === "analyzing" && (
        <div className="card card-pad flex flex-col items-center gap-4 py-16 text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-rose-light border-t-rose" />
          <div>
            <h2 className="text-2xl">Mapping your face…</h2>
            <p className="mt-1 text-sm text-cocoa-soft">Analyzing skin zones and possible blemish areas privately on your device.</p>
          </div>
        </div>
      )}

      {step === "quiz" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <div className="space-y-4">
            {analysisError && <Notice tone="warn">{analysisError}</Notice>}
            <button onClick={restart} className="btn-ghost">
              Retake photo
            </button>
          </div>
          <div className="card card-pad">
            <h2 className="text-2xl font-semibold">Skin questionnaire</h2>
            <div className="mt-6 space-y-7">
              {QUIZ.map((q, i) => (
                <fieldset key={q.key}>
                  <legend className="mb-3 text-sm font-medium">
                    <span className="mr-2 text-rose">{i + 1}.</span>
                    {q.q}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((o) => (
                      <button
                        key={o.v}
                        type="button"
                        onClick={() => updateAnswer(q.key, o.v)}
                        className={answers[q.key] === o.v ? "chip-on" : "chip-off"}
                        aria-pressed={answers[q.key] === o.v}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
            <button className="btn-primary mt-8 w-full" disabled={QUIZ.some((q) => !answers[q.key])} onClick={() => setStep("results")}>
              See Your Skin Report <ArrowIcon width={18} height={18} />
            </button>
          </div>
        </div>
      )}

      {step === "results" && estimate && (
        <div className="space-y-6 animate-fade-up">
          {/* Top Report Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Automatic Skin Analysis</p>
              <h2 className="mt-1 text-3xl font-semibold">Your Skin Report</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EstimateBadge />
              <button onClick={restart} className="btn-ghost btn-sm">
                New scan
              </button>
            </div>
          </div>

          {metrics && !metrics.quality.ok && (
            <Notice tone="warn">
              <strong className="font-medium">Photo lighting note:</strong> {metrics.quality.issues.join(" ")}
            </Notice>
          )}

          {/* Dermatologist Warning Banner (shown clearly when painful, deep, widespread, scarring, or persistent) */}
          {estimate.needsDermatologist && estimate.dermatologistReason && (
            <div className="rounded-3xl border border-[#EAB8B8] bg-[#FDF1F1] p-5 shadow-soft" role="alert">
              <p className="text-sm font-semibold text-[#8A2E2E]">⚠ Dermatologist consultation recommended</p>
              <p className="mt-1 text-sm leading-relaxed text-[#6E2A2A]">{estimate.dermatologistReason}</p>
            </div>
          )}

          {/* Visual Face Map + Metrics & Possible Blemishes Summary */}
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="card overflow-hidden p-4">
              {metrics ? (
                <>
                  <canvas ref={mapRef} className="w-full rounded-[1.5rem]" aria-label="Your face map with possible blemish highlights" />
                  <div className="mt-3 rounded-2xl bg-blush/55 p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-cocoa">
                        Possible blemish areas (estimate):{" "}
                        <span className="text-rose">{metrics.blemishes.count}</span>
                      </span>
                      <span className="text-[11px] text-cocoa-soft">Estimate, not a medical diagnosis</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(["forehead", "cheeks", "nose", "chin"] as const).map((z) => (
                        <span
                          key={z}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] capitalize ${
                            metrics.blemishes.zones[z] > 0 ? "bg-rose text-white font-medium" : "bg-white text-cocoa-soft"
                          }`}
                        >
                          {z}: {metrics.blemishes.zones[z]}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] text-cocoa-soft">
                      Soft rings mark localized red or textured spots estimated from the photo. A photo alone cannot identify a specific acne type.
                    </p>
                  </div>
                  <p className="mt-2 px-2 text-[11px] text-cocoa-soft">Photo stays in this browser tab only and is never uploaded.</p>
                </>
              ) : (
                <div className="flex min-h-48 items-center justify-center rounded-[1.5rem] bg-blush p-8 text-center text-sm text-cocoa-soft">
                  No face map — these estimates come from your questionnaire answers only.
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="card card-pad">
                <p className="eyebrow">Skin type estimate</p>
                <h3 className="mt-2 text-4xl font-semibold capitalize">
                  {estimate.skinType}
                  {estimate.sensitive && <span className="text-rose"> · sensitive</span>}
                </h3>
                <p className="mt-1 text-xs text-cocoa-soft">
                  Estimate, not a medical diagnosis. Refine with the 4 quick questions below for a more tailored report.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <RingProgress label="Oiliness" value={estimate.oiliness} />
                  <RingProgress label="Dryness" value={estimate.dryness} sub="Estimate" />
                  {metrics && <RingProgress label="Redness" value={metrics.redness} />}
                  {metrics && <RingProgress label="Uneven tone" value={metrics.unevenness} />}
                </div>
                <div className="mt-6 space-y-4">
                  <Meter label="Oiliness" value={estimate.oiliness} />
                  <Meter label="Dryness" value={estimate.dryness} hint="Answer the feel questions below to refine dryness accuracy." />
                  {metrics && <Meter label="Redness indicator" value={metrics.redness} />}
                  {metrics && <Meter label="Uneven tone" value={metrics.unevenness} />}
                </div>
              </div>

              {metrics && (
                <div className="card card-pad grid gap-5 sm:grid-cols-3">
                  <div>
                    <p className="label">Skin tone</p>
                    <div className="flex items-center gap-3">
                      <span className="h-11 w-11 rounded-full border-2 border-white shadow-soft" style={{ background: metrics.tone.hex }} />
                      <span>
                        <span className="block font-display text-lg">{metrics.tone.category}</span>
                        <span className="text-xs text-cocoa-soft">ITA° {Math.round(metrics.tone.ita)}</span>
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="label">Undertone</p>
                    <p className="font-display text-lg capitalize">{metrics.tone.undertone}</p>
                    <Link href="/color-studio" className="text-xs font-medium text-rose">
                      Refine in Color Studio →
                    </Link>
                  </div>
                  <div>
                    <p className="label">Face shape</p>
                    <p className="font-display text-lg">{metrics.faceShape}</p>
                    <Link href="/color-studio?tab=face" className="text-xs font-medium text-rose">
                      Makeup guide →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4 Quick Blemish & Skin Context Questions (live-refines report immediately) */}
          <div className="card card-pad space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Refine Your Report (4 quick questions)</p>
                <h3 className="mt-1 text-2xl font-semibold">Tell us how blemishes feel</h3>
                <p className="text-sm text-cocoa-soft">Photos alone cannot diagnose acne type. Tap your answers to tailor educational guidance below instantly.</p>
              </div>
              <button type="button" onClick={() => setShowMoreQuiz((s) => !s)} className="btn-ghost btn-sm">
                {showMoreQuiz ? "Hide feel questions" : "+ Refine oil/dryness"}
              </button>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {ACNE_QUICK_QUESTIONS.map((q, idx) => (
                <fieldset key={q.key} className="rounded-2xl bg-cream/70 p-4">
                  <legend className="mb-2.5 text-sm font-medium text-cocoa">
                    <span className="mr-1.5 text-rose">{idx + 1}.</span>
                    {q.q}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((o) => (
                      <button
                        key={o.v}
                        type="button"
                        onClick={() => updateAnswer(q.key, o.v)}
                        className={answers[q.key] === o.v ? "chip-on py-1.5 text-xs" : "chip-off py-1.5 text-xs"}
                        aria-pressed={answers[q.key] === o.v}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>

            {showMoreQuiz && (
              <div className="grid gap-4 border-t border-rose-light/50 pt-4 md:grid-cols-2">
                {QUIZ.slice(0, 6).map((q) => (
                  <fieldset key={q.key} className="rounded-2xl bg-cream/50 p-3.5">
                    <legend className="mb-2 text-xs font-medium text-cocoa">{q.q}</legend>
                    <div className="flex flex-wrap gap-1.5">
                      {q.options.map((o) => (
                        <button
                          key={o.v}
                          type="button"
                          onClick={() => updateAnswer(q.key, o.v)}
                          className={answers[q.key] === o.v ? "chip-on py-1 px-3 text-xs" : "chip-off py-1 px-3 text-xs"}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}
          </div>

          {/* Automatic Issue-by-Issue Breakdown (What we noticed / Common reasons / What can help) */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Detailed Breakdown</p>
                <h3 className="mt-1 text-2xl font-semibold">What we noticed &amp; what can help</h3>
              </div>
              <EstimateBadge />
            </div>

            {estimate.concerns.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {estimate.concerns.map((c) => (
                  <span key={c.key} className={`rounded-full px-3.5 py-1 text-xs font-medium ${LEVEL_STYLE[c.level]}`}>
                    {c.label} · {c.level}
                  </span>
                ))}
              </div>
            )}

            <div className="grid gap-5">
              {estimate.issueKeys.map((k: IssueGuideKey) => {
                const guide = ISSUE_GUIDES[k];
                if (!guide) return null;
                return (
                  <article key={k} className="card card-pad space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-rose">{guide.category}</p>
                        <h4 className="mt-0.5 text-2xl font-semibold text-cocoa">{guide.title}</h4>
                      </div>
                      <span className="rounded-full bg-cream px-3 py-1 text-[11px] text-cocoa-soft">General educational info</span>
                    </div>

                    {guide.seeDoctor && <Notice tone="warn">{guide.seeDoctor}</Notice>}

                    <div className="grid gap-4 lg:grid-cols-3">
                      <div className="rounded-2xl bg-blush/45 p-4">
                        <p className="label text-rose">What we noticed</p>
                        <p className="text-sm leading-relaxed text-cocoa">{guide.summary}</p>
                      </div>
                      <div className="rounded-2xl bg-cream p-4">
                        <p className="label">Common reasons</p>
                        <ul className="space-y-1.5 text-sm text-cocoa-soft">
                          {guide.causes.map((c) => (
                            <li key={c} className="flex gap-2">
                              <span className="text-rose">•</span>
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-2xl bg-cream p-4">
                        <p className="label">What can help</p>
                        <ul className="space-y-1.5 text-sm text-cocoa-soft">
                          {guide.solutions.map((s) => (
                            <li key={s} className="flex gap-2">
                              <span className="text-rose">✓</span>
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-medium text-cocoa-soft">Helpful ingredient types:</span>
                      {guide.ingredients.map((ing) => (
                        <span key={ing} className="rounded-full bg-blush px-3 py-1 text-xs font-medium text-rose">
                          {ing}
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Sephora Skincare Recommendations (Strictly from Neon DB) */}
          <SephoraRecommendations
            skinType={estimate.skinType}
            concerns={estimate.concerns.map((c) => c.key)}
            glowHref={glowHref}
          />

          <Limitations quality={metrics?.quality.issues ?? []} />

          {/* Save Report & Consented Photo */}
          <div className="card card-pad flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-xl">Keep your skin report</h3>
              <p className="text-sm text-cocoa-soft">Saves your report numbers to My Glow history. Your photo is not uploaded unless you opt in.</p>
              {saveMsg && <p className="mt-1 text-xs text-[#8A2E2E]">{saveMsg}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {user ? (
                <button className="btn-primary" onClick={saveResults} disabled={saveState === "saving" || saveState === "saved"}>
                  {saveState === "saved" ? (
                    <>
                      <CheckIcon width={18} height={18} /> Saved to My Glow
                    </>
                  ) : saveState === "saving" ? (
                    "Saving…"
                  ) : (
                    "Save updated report"
                  )}
                </button>
              ) : (
                <Link href="/signup?next=/skin-scan" className="btn-primary">
                  Create account to save
                </Link>
              )}
              {user &&
                metrics &&
                (photoConsent ? (
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <button className="btn-ghost" onClick={savePhoto} disabled={photoSave === "saving" || photoSave === "saved"}>
                      {photoSave === "saved"
                        ? "Photo saved"
                        : photoSave === "saving"
                        ? "Saving photo…"
                        : photoSave === "error"
                        ? "Retry saving photo"
                        : shareWithAdmin
                        ? "Save photo (shared with admin)"
                        : "Also save photo (private)"}
                    </button>
                    {photoSave !== "saved" && (
                      <label className="flex max-w-xs cursor-pointer items-start gap-2 text-[11px] leading-snug text-cocoa-soft">
                        <input
                          type="checkbox"
                          checked={shareWithAdmin}
                          onChange={(e) => setShareWithAdmin(e.target.checked)}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#AD456F]"
                        />
                        <span>I agree to share this selected photo with Auralle&apos;s administrator for platform support and management purposes.</span>
                      </label>
                    )}
                  </div>
                ) : (
                  <Link href="/profile#privacy" className="btn-ghost">
                    Enable photo saving
                  </Link>
                ))}
            </div>
          </div>

          {/* Connected next steps */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href={glowHref} className="card group flex items-center justify-between p-6 hover:shadow-glow">
              <span>
                <span className="block font-display text-xl">Build my Glow Routine</span>
                <span className="text-sm text-cocoa-soft">Pre-filled with your detected skin type &amp; concerns</span>
              </span>
              <ArrowIcon className="text-rose transition group-hover:translate-x-1" />
            </Link>
            <Link href="/color-studio" className="card group flex items-center justify-between p-6 hover:shadow-glow">
              <span>
                <span className="block font-display text-xl">Find my colours</span>
                <span className="text-sm text-cocoa-soft">Palette, shades and virtual try-on</span>
              </span>
              <ArrowIcon className="text-rose transition group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

const round = (v: number) => Math.round(v * 10) / 10;

function SephoraRecommendations({ skinType, concerns, glowHref }: { skinType: string; concerns: string[]; glowHref: string }) {
  const { user } = useUser();
  const [data, setData] = useState<SephoraRecResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<Record<string, string>>({});

  const concernsParam = concerns.join(",");
  useEffect(() => {
    setLoading(true);
    fetch(`/api/skin-recommendations?skinType=${encodeURIComponent(skinType)}&concerns=${encodeURIComponent(concernsParam)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: SephoraRecResponse | null) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [skinType, concernsParam]);

  async function saveToMyGlow(p: SephoraRecItem, slotKey: string) {
    if (!user) {
      setActionMsg((m) => ({ ...m, [slotKey]: "Log in to save to My Glow." }));
      return;
    }
    try {
      await api("/api/saved", {
        method: "POST",
        body: JSON.stringify({
          kind: "product",
          source: "products",
          ref_id: p.id,
          label: `${p.brand ? p.brand + " · " : ""}${p.name}`.slice(0, 160),
          data: { price: p.price, currency: p.currency, retailer: "Sephora" },
        }),
      });
      setActionMsg((m) => ({ ...m, [slotKey]: "Saved to My Glow!" }));
    } catch (e) {
      setActionMsg((m) => ({ ...m, [slotKey]: (e as Error).message }));
    }
  }

  async function addToGlowRoutine(p: SephoraRecItem, slotLabel: string, slotKey: string) {
    if (!user) {
      setActionMsg((m) => ({ ...m, [slotKey]: "Log in to add to your saved Glow Routine." }));
      return;
    }
    try {
      await api("/api/saved", {
        method: "POST",
        body: JSON.stringify({
          kind: "routine",
          source: "routine",
          ref_id: p.id,
          label: `${slotLabel}: ${p.brand ? p.brand + " " : ""}${p.name}`.slice(0, 160),
          data: { skinType, concerns: concernsParam, step: slotLabel, product: p.name, brand: p.brand ?? "" },
        }),
      });
      setActionMsg((m) => ({ ...m, [slotKey]: "Added to Glow Routine!" }));
    } catch (e) {
      setActionMsg((m) => ({ ...m, [slotKey]: (e as Error).message }));
    }
  }

  const slotEntries = data
    ? (["cleanser", "serum", "moisturizer", "sunscreen"] as const).map((k) => ({ key: k, ...data.slots[k] }))
    : [];
  const missingAnySlot = slotEntries.some((s) => !s.product);

  return (
    <section className="card card-pad space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Database Matches · Sephora</p>
          <h3 className="mt-1 text-2xl font-semibold">Recommended for your skin</h3>
          <p className="mt-1 text-sm text-cocoa-soft">
            Matched to your {skinType} skin estimate from skincare products currently in your database (plain-text Sephora listing — no partnership or endorsement implied).
          </p>
        </div>
        <Link href={glowHref} className="btn-soft btn-sm">
          Open matched Glow Routine →
        </Link>
      </div>

      <Notice>Suggestions are general, not medical advice. Patch test new products.</Notice>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-40" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {slotEntries.map((slot) => (
            <div key={slot.key} className="flex flex-col rounded-3xl border border-rose-light/60 bg-cream/60 p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-full bg-blush px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-rose">
                  {slot.label}
                </span>
                {slot.product && <span className="text-[11px] text-cocoa-soft">Retailer: Sephora</span>}
              </div>

              {slot.product ? (
                <>
                  <div className="flex gap-4">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-rose-light/50 bg-white p-2">
                      {slot.product.image_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={slot.product.image_url}
                          alt={`${slot.product.brand ?? ""} ${slot.product.name}`}
                          className="h-full w-full object-contain"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="font-display text-xl text-rose">{(slot.product.brand ?? slot.product.name).charAt(0)}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-rose">
                        {slot.product.brand ?? "Sephora listed"}
                      </p>
                      <p className="line-clamp-2 font-display text-base font-semibold text-cocoa">{slot.product.name}</p>
                      {slot.product.price != null && (
                        <p className="mt-0.5 text-xs font-medium text-cocoa-soft">
                          {slot.product.currency ?? ""} {slot.product.price.toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-cocoa-soft">{slot.product.reason}</p>

                  {slot.product.matched.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {slot.product.matched.map((m) => (
                        <span key={m} className="rounded-full bg-white px-2.5 py-0.5 text-[11px] text-rose">
                          {m}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                    <button type="button" onClick={() => saveToMyGlow(slot.product!, slot.key)} className="btn-soft btn-sm">
                      <BookmarkIcon width={14} height={14} /> Save to My Glow
                    </button>
                    <button type="button" onClick={() => addToGlowRoutine(slot.product!, slot.label, slot.key)} className="btn-ghost btn-sm">
                      + Add to Glow Routine
                    </button>
                    {slot.product.url && /^https?:\/\//.test(slot.product.url) && (
                      <a href={slot.product.url} target="_blank" rel="noopener noreferrer nofollow" className="ml-auto text-xs font-medium text-rose hover:underline">
                        View ↗
                      </a>
                    )}
                  </div>
                  {actionMsg[slot.key] && <p className="mt-2 text-xs text-rose">{actionMsg[slot.key]}</p>}
                </>
              ) : (
                <div className="flex flex-1 flex-col justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-cocoa">Look for these ingredient types:</p>
                    <p className="mt-1 text-sm text-cocoa-soft">{slot.fallbackIngredientGuide}</p>
                  </div>
                  <p className="rounded-2xl bg-white px-3.5 py-2.5 text-xs text-cocoa-soft">
                    Sephora {slot.label.toLowerCase()} products will appear here once imported into your database.
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {(!data?.hasSephoraProducts || missingAnySlot) && data?.csvColumns && (
        <div className="rounded-2xl border border-dashed border-rose-light bg-white p-4 text-xs text-cocoa-soft">
          <p className="font-medium text-cocoa">Want to import more Sephora skincare products into your database?</p>
          <p className="mt-1">
            Import a CSV with columns:{" "}
            <code className="rounded bg-cream px-1.5 py-0.5 text-cocoa">{data.csvColumns.join(", ")}</code> using{" "}
            <code className="rounded bg-cream px-1.5 py-0.5 text-cocoa">npm run db:import -- products your-sephora.csv</code>.
          </p>
        </div>
      )}
    </section>
  );
}

function Stepper({ step }: { step: Step }) {
  const steps = [
    ["capture", "Photo"],
    ["analyzing", "Scan"],
    ["results", "Your Skin Report"],
  ] as const;
  const idx = step === "quiz" ? 1 : steps.findIndex(([s]) => s === step);
  return (
    <ol className="flex items-center gap-2 text-xs sm:text-sm">
      {steps.map(([s, label], i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${i <= idx ? "bg-rose text-white" : "bg-white text-cocoa-soft"}`}>
            {i < idx ? "✓" : i + 1}
          </span>
          <span className={i <= idx ? "font-medium" : "text-cocoa-soft"}>{label}</span>
          {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-rose-light sm:w-12" />}
        </li>
      ))}
    </ol>
  );
}

export function Limitations({ quality }: { quality: string[] }) {
  return (
    <div className="rounded-3xl border border-beige bg-beige/30 p-6">
      <h3 className="text-xl">Limitations of these results</h3>
      <ul className="mt-3 grid gap-2 text-sm text-cocoa-soft sm:grid-cols-2">
        <li>• <strong className="text-cocoa">Lighting</strong> — warm bulbs, shadows and flash change colour and shine readings.</li>
        <li>• <strong className="text-cocoa">Camera quality</strong> — beauty filters, compression and low resolution hide texture.</li>
        <li>• <strong className="text-cocoa">Skin-tone bias</strong> — computer vision is less accurate on some skin tones, especially deeper tones; redness is harder to see on deeper skin.</li>
        <li>• <strong className="text-cocoa">Not a diagnosis</strong> — Auralle cannot diagnose skin conditions or acne types. See a dermatologist for medical concerns.</li>
      </ul>
      {quality.length > 0 && <p className="mt-3 text-sm text-[#7A4B1F]">This photo had quality issues: {quality.join(" ")}</p>}
    </div>
  );
}
