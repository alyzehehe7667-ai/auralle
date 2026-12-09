"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CameraCapture } from "@/components/CameraCapture";
import { ConsentScreen, useProcessingConsent } from "@/components/ConsentGate";
import { EstimateBadge, Meter, Notice } from "@/components/ui";
import { RingProgress } from "@/components/Motion";
import { ArrowIcon, CheckIcon } from "@/components/icons";
import { useUser } from "@/components/UserProvider";
import { analyzeImage, drawFaceMap, NoFaceError, type FaceMetrics } from "@/lib/face-analysis";
import { ISSUE_GUIDES, QUIZ, estimateSkin, type IssueGuideKey, type QuizAnswers, type SkinEstimate } from "@/lib/skin-estimate";
import { api, localSet, type StoredScan } from "@/lib/client";

type Step = "capture" | "analyzing" | "quiz" | "results";

const LEVEL_STYLE = { low: "bg-cream text-cocoa-soft", moderate: "bg-blush text-rose", high: "bg-rose text-white" } as const;

export function ScanFlow() {
  const { consent, give } = useProcessingConsent();
  const { user } = useUser();
  const [step, setStep] = useState<Step>("capture");
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [metrics, setMetrics] = useState<FaceMetrics | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [estimate, setEstimate] = useState<SkinEstimate | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [photoSave, setPhotoSave] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [shareWithAdmin, setShareWithAdmin] = useState(false);
  const [photoConsent, setPhotoConsent] = useState<boolean | null>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!user) return;
    api<{ profile: { photo_consent: boolean } }>("/api/profile").then((d) => setPhotoConsent(d.profile.photo_consent)).catch(() => setPhotoConsent(false));
  }, [user]);

  async function onCapture(canvas: HTMLCanvasElement) {
    setPhoto(canvas);
    setMetrics(null);
    setAnalysisError(null);
    setStep("analyzing");
    try {
      const m = await analyzeImage(canvas);
      setMetrics(m);
    } catch (err) {
      setAnalysisError(
        err instanceof NoFaceError
          ? err.message
          : "The face analysis model couldn't load (check your internet connection). You can retake the photo, or continue with the questionnaire only — we won't show any photo-based results."
      );
    }
    setStep("quiz");
  }

  // Draw the face map once results are visible
  useEffect(() => {
    if (step !== "results" || !photo || !metrics || !mapRef.current) return;
    const c = mapRef.current;
    c.width = photo.width;
    c.height = photo.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(photo, 0, 0);
    const tint = (v: number) => `rgba(173,69,111,${0.12 + (v / 100) * 0.45})`;
    drawFaceMap(ctx, metrics.landmarks, c.width, c.height, {
      forehead: tint(metrics.zones.forehead.shine * 400),
      nose: tint(metrics.zones.nose.shine * 400),
      leftCheek: tint(metrics.redness),
      rightCheek: tint(metrics.redness),
      chin: tint(metrics.unevenness),
    });
  }, [step, photo, metrics]);

  function finishQuiz() {
    const est = estimateSkin(answers, metrics ? { oiliness: metrics.oiliness, redness: metrics.redness, unevenness: metrics.unevenness, texture: metrics.texture } : null);
    setEstimate(est);
    setStep("results");
    const stored: StoredScan = {
      created_at: new Date().toISOString(),
      skin_type: est.skinType,
      oiliness: est.oiliness,
      dryness: est.dryness,
      redness: metrics?.redness ?? null,
      unevenness: metrics?.unevenness ?? null,
      tone_hex: metrics?.tone.hex ?? null,
      lab_l: metrics?.tone.lab.L ?? null,
      lab_a: metrics?.tone.lab.a ?? null,
      lab_b: metrics?.tone.lab.b ?? null,
      ita: metrics?.tone.ita ?? null,
      undertone: metrics?.tone.undertone ?? null,
      face_shape: metrics?.faceShape ?? null,
      concerns: est.concerns,
    };
    localSet("latestScan", stored);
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
          questionnaire: answers,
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
    setPhoto(null);
    setMetrics(null);
    setEstimate(null);
    setAnswers({});
    setSaveState("idle");
    setPhotoSave("idle");
    setStep("capture");
  }

  if (consent === null) return <div className="skeleton h-80" />;
  if (!consent) return <ConsentScreen onAccept={give} purpose="scan your skin" />;

  return (
    <div className="space-y-8">
      <Stepper step={step} />

      {step === "capture" && (
        <div className="card card-pad">
          <h2 className="text-2xl font-semibold">Take or upload a selfie</h2>
          <p className="mb-6 mt-1 text-sm text-cocoa-soft">Your photo is analysed in this browser tab and isn&apos;t uploaded.</p>
          <CameraCapture onCapture={onCapture} />
        </div>
      )}

      {step === "analyzing" && (
        <div className="card card-pad flex flex-col items-center gap-5 py-16 text-center">
          <div className="relative h-20 w-20">
            <div className="absolute inset-0 animate-ping rounded-full bg-rose-light" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-rose text-white">✦</div>
          </div>
          <div>
            <h2 className="text-2xl">Mapping your face…</h2>
            <p className="mt-1 text-sm text-cocoa-soft">Finding 468 facial landmarks on your device. The first scan can take a few seconds.</p>
          </div>
        </div>
      )}

      {step === "quiz" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <div className="space-y-4">
            {analysisError ? (
              <Notice tone="warn">{analysisError}</Notice>
            ) : (
              <Notice tone="info">Face found and measured. Now a few questions — photos alone can&apos;t tell how your skin feels.</Notice>
            )}
            {metrics && !metrics.quality.ok && (
              <Notice tone="warn">
                <strong className="font-medium">Photo quality:</strong>
                <ul className="mt-1 list-disc pl-4">{metrics.quality.issues.map((i) => <li key={i}>{i}</li>)}</ul>
                <button onClick={restart} className="mt-2 font-medium underline">Retake photo</button>
              </Notice>
            )}
            {analysisError && <button onClick={restart} className="btn-ghost">Retake photo</button>}
          </div>
          <div className="card card-pad">
            <h2 className="text-2xl font-semibold">Skin questionnaire</h2>
            <div className="mt-6 space-y-7">
              {QUIZ.map((q, i) => (
                <fieldset key={q.key}>
                  <legend className="mb-3 text-sm font-medium"><span className="mr-2 text-rose">{i + 1}.</span>{q.q}</legend>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((o) => (
                      <button key={o.v} type="button" onClick={() => setAnswers({ ...answers, [q.key]: o.v })} className={answers[q.key] === o.v ? "chip-on" : "chip-off"} aria-pressed={answers[q.key] === o.v}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
            <button className="btn-primary mt-8 w-full" disabled={QUIZ.some((q) => !answers[q.key])} onClick={finishQuiz}>
              See my results <ArrowIcon width={18} height={18} />
            </button>
          </div>
        </div>
      )}

      {step === "results" && estimate && (
        <div className="space-y-6 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <EstimateBadge />
            <button onClick={restart} className="btn-ghost btn-sm">New scan</button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            {/* Face map */}
            <div className="card overflow-hidden p-4">
              {metrics ? (
                <>
                  <canvas ref={mapRef} className="w-full rounded-[1.5rem]" aria-label="Your face map" />
                  <div className="mt-3 flex flex-wrap gap-2 px-2 text-[11px] text-cocoa-soft">
                    <span>Zones: forehead & nose → shine · cheeks → redness · chin → evenness. Deeper pink = higher reading.</span>
                  </div>
                  <p className="mt-2 px-2 text-[11px] text-cocoa-soft">This image exists only in this tab and disappears when you leave.</p>
                </>
              ) : (
                <div className="flex min-h-48 items-center justify-center rounded-[1.5rem] bg-blush p-8 text-center text-sm text-cocoa-soft">
                  No face map — photo analysis wasn&apos;t available, so these results come from your questionnaire only.
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="card card-pad">
                <p className="eyebrow">Skin type estimate</p>
                <h2 className="mt-2 text-4xl font-semibold capitalize">{estimate.skinType}{estimate.sensitive && <span className="text-rose"> · sensitive</span>}</h2>
                <p className="mt-1 text-xs text-cocoa-soft">Based on {metrics ? "your photo (shine) and questionnaire" : "your questionnaire only"}.</p>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <RingProgress label="Oiliness" value={estimate.oiliness} />
                  <RingProgress label="Dryness" value={estimate.dryness} sub="Quiz-led" />
                  {metrics && <RingProgress label="Redness" value={metrics.redness} />}
                  {metrics && <RingProgress label="Unevenness" value={metrics.unevenness} />}
                </div>
                <div className="mt-6 space-y-4">
                  <Meter label="Oiliness" value={estimate.oiliness} />
                  <Meter label="Dryness" value={estimate.dryness} hint="Mostly from your answers — photos can't reliably measure dryness." />
                  {metrics && <Meter label="Redness indicator" value={metrics.redness} />}
                  {metrics && <Meter label="Tone unevenness" value={metrics.unevenness} />}
                </div>
              </div>

              {metrics && (
                <div className="card card-pad grid gap-5 sm:grid-cols-3">
                  <div>
                    <p className="label">Skin tone</p>
                    <div className="flex items-center gap-3">
                      <span className="h-11 w-11 rounded-full border-2 border-white shadow-soft" style={{ background: metrics.tone.hex }} />
                      <span><span className="block font-display text-lg">{metrics.tone.category}</span><span className="text-xs text-cocoa-soft">ITA° {Math.round(metrics.tone.ita)}</span></span>
                    </div>
                  </div>
                  <div>
                    <p className="label">Undertone</p>
                    <p className="font-display text-lg capitalize">{metrics.tone.undertone}</p>
                    <Link href="/color-studio" className="text-xs font-medium text-rose">Refine in Color Studio →</Link>
                  </div>
                  <div>
                    <p className="label">Face shape</p>
                    <p className="font-display text-lg">{metrics.faceShape}</p>
                    <Link href="/color-studio?tab=face" className="text-xs font-medium text-rose">Makeup guide →</Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card card-pad">
            <h2 className="text-2xl font-semibold">Skin concern report</h2>
            {estimate.concerns.length === 0 ? (
              <p className="mt-3 text-sm text-cocoa-soft">No notable concerns came up. Keep protecting your skin barrier and wearing daily sunscreen.</p>
            ) : (
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {estimate.concerns.map((c) => (
                  <li key={c.key} className="flex items-center justify-between gap-3 rounded-2xl border border-rose-light/60 px-4 py-3">
                    <span><span className="block font-medium">{c.label}</span><span className="text-xs text-cocoa-soft">Source: {c.source}</span></span>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${LEVEL_STYLE[c.level]}`}>{c.level}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-cocoa-soft">If you have painful, persistent or spreading skin problems, please see a dermatologist.</p>
          </div>

          <Limitations quality={metrics?.quality.issues ?? []} />

          <IssueSolutions issueKeys={estimate.issueKeys} />

          <div className="card card-pad flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-xl">Keep your results</h3>
              <p className="text-sm text-cocoa-soft">Saves the numbers only. Your photo is not uploaded.</p>
              {saveMsg && <p className="mt-1 text-xs text-[#8A2E2E]">{saveMsg}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {user ? (
                <button className="btn-primary" onClick={saveResults} disabled={saveState === "saving" || saveState === "saved"}>
                  {saveState === "saved" ? <><CheckIcon width={18} height={18} /> Saved to My Glow</> : saveState === "saving" ? "Saving…" : "Save results"}
                </button>
              ) : (
                <Link href="/signup?next=/skin-scan" className="btn-primary">Create account to save</Link>
              )}
              {user && metrics && (
                photoConsent ? (
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <button className="btn-ghost" onClick={savePhoto} disabled={photoSave === "saving" || photoSave === "saved"}>
                      {photoSave === "saved" ? "Photo saved" : photoSave === "saving" ? "Saving photo…" : photoSave === "error" ? "Retry saving photo" : shareWithAdmin ? "Save photo (shared with admin)" : "Also save photo (private)"}
                    </button>
                    {photoSave !== "saved" && (
                      <label className="flex max-w-xs cursor-pointer items-start gap-2 text-[11px] leading-snug text-cocoa-soft">
                        <input type="checkbox" checked={shareWithAdmin} onChange={(e) => setShareWithAdmin(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#AD456F]" />
                        <span>I agree to share this selected photo with Auralle&apos;s administrator for platform support and management purposes.</span>
                      </label>
                    )}
                  </div>
                ) : (
                  <Link href="/profile#privacy" className="btn-ghost">Enable photo saving</Link>
                )
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/glow-routine" className="card group flex items-center justify-between p-6 hover:shadow-glow">
              <span><span className="block font-display text-xl">Build my Glow Routine</span><span className="text-sm text-cocoa-soft">Morning & night steps for your skin</span></span>
              <ArrowIcon className="text-rose transition group-hover:translate-x-1" />
            </Link>
            <Link href="/color-studio" className="card group flex items-center justify-between p-6 hover:shadow-glow">
              <span><span className="block font-display text-xl">Find my colours</span><span className="text-sm text-cocoa-soft">Palette, shades and try-on</span></span>
              <ArrowIcon className="text-rose transition group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

const round = (v: number) => Math.round(v * 10) / 10;

function Stepper({ step }: { step: Step }) {
  const steps = [["capture", "Photo"], ["quiz", "Questions"], ["results", "Results"]] as const;
  const idx = step === "analyzing" ? 0 : steps.findIndex(([s]) => s === step);
  return (
    <ol className="flex items-center gap-2 text-xs sm:text-sm">
      {steps.map(([s, label], i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${i <= idx ? "bg-rose text-white" : "bg-white text-cocoa-soft"}`}>{i < idx ? "✓" : i + 1}</span>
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
        <li>• <strong className="text-cocoa">Not a diagnosis</strong> — Auralle can&apos;t detect skin diseases. See a dermatologist for medical concerns.</li>
      </ul>
      {quality.length > 0 && <p className="mt-3 text-sm text-[#7A4B1F]">This photo had quality issues: {quality.join(" ")}</p>}
    </div>
  );
}

type RecProduct = { id: number; source: "products" | "pakistani_products"; name: string; brand: string | null; price: number | null; currency: string | null; image_url: string | null; url: string | null };

function IssueSolutions({ issueKeys }: { issueKeys: IssueGuideKey[] }) {
  const [selected, setSelected] = useState<IssueGuideKey>(issueKeys[0] ?? "clogged");
  const [recs, setRecs] = useState<RecProduct[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  useEffect(() => {
    if (!issueKeys.includes(selected) && issueKeys[0]) setSelected(issueKeys[0]);
  }, [issueKeys, selected]);

  const guide = ISSUE_GUIDES[selected] ?? ISSUE_GUIDES.clogged;

  useEffect(() => {
    setLoadingRecs(true);
    api<{ items: RecProduct[] }>(`/api/products?concern=${guide.concernFilter}`)
      .then((d) => setRecs(d.items.slice(0, 6)))
      .catch(() => setRecs([]))
      .finally(() => setLoadingRecs(false));
  }, [guide.concernFilter]);

  return (
    <div className="card card-pad space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Acne patterns, causes &amp; solutions</p>
          <h2 className="mt-1 text-2xl font-semibold">Detailed guidance &amp; product recommendations</h2>
        </div>
        <EstimateBadge />
      </div>

      <div className="flex flex-wrap gap-2">
        {issueKeys.map((k) => (
          <button key={k} type="button" onClick={() => setSelected(k)} className={selected === k ? "chip-on" : "chip-off"}>
            {ISSUE_GUIDES[k].title.split(" (")[0]}
          </button>
        ))}
      </div>

      <div className="rounded-3xl bg-cream p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-rose">{guide.category}</p>
        <h3 className="mt-1 text-2xl font-semibold">{guide.title}</h3>
        <p className="mt-2 text-sm text-cocoa-soft">{guide.summary}</p>
        {guide.seeDoctor && <div className="mt-4"><Notice tone="warn">{guide.seeDoctor}</Notice></div>}

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-5 shadow-soft">
            <p className="label">Possible causes</p>
            <ul className="mt-2 space-y-2 text-sm text-cocoa-soft">
              {guide.causes.map((c) => <li key={c} className="flex gap-2"><span className="text-rose">•</span><span>{c}</span></li>)}
            </ul>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-soft">
            <p className="label">Gentle solutions &amp; habits</p>
            <ul className="mt-2 space-y-2 text-sm text-cocoa-soft">
              {guide.solutions.map((s) => <li key={s} className="flex gap-2"><span className="text-rose">✓</span><span>{s}</span></li>)}
            </ul>
          </div>
        </div>

        <div className="mt-5">
          <p className="label">Recommended active ingredients</p>
          <div className="flex flex-wrap gap-2">
            {guide.ingredients.map((ing) => <span key={ing} className="rounded-full bg-blush px-3.5 py-1 text-xs font-medium text-rose">{ing}</span>)}
          </div>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="label mb-0">Real matching products from Beauty Shelf</p>
          <Link href="/beauty-shelf" className="text-xs font-medium text-rose">Browse all →</Link>
        </div>
        {loadingRecs ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-24" />)}</div>
        ) : recs.length === 0 ? (
          <p className="text-sm text-cocoa-soft">Explore matching products in <Link href="/beauty-shelf" className="font-medium text-rose">Beauty Shelf</Link>.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recs.map((p) => (
              <div key={`${p.source}-${p.id}`} className="flex items-center gap-3 rounded-2xl border border-rose-light/60 bg-white p-3.5 shadow-soft">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blush">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" /> : <span className="font-display text-lg text-rose">{(p.brand ?? p.name).charAt(0)}</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] uppercase tracking-wider text-rose">{p.brand ?? (p.source === "pakistani_products" ? "Pakistani brand" : "International")}</p>
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-xs text-cocoa-soft">{p.price != null ? `${p.currency ?? ""} ${p.price.toLocaleString()}` : "Ingredient match"}</p>
                </div>
                {p.url && /^https?:\/\//.test(p.url) && <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="text-xs font-medium text-rose">View ↗</a>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
