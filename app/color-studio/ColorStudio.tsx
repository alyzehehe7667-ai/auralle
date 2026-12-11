"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState, EstimateBadge, Notice, SwatchDot, Tabs } from "@/components/ui";
import { CameraCapture } from "@/components/CameraCapture";
import { ConsentScreen, useProcessingConsent } from "@/components/ConsentGate";
import { useUser } from "@/components/UserProvider";
import { analyzeImage, NoFaceError } from "@/lib/face-analysis";
import { deltaE, itaCategory, ita as itaOf, textOn, type Lab, type Undertone } from "@/lib/color";
import { FACE_SHAPES, OCCASIONS, SEASONS, TUTORIALS, seasonFor, type Contrast, type FaceShape, type OccasionKey, type TutorialKey } from "@/lib/beauty-data";
import { api, localGet, localSet, type StoredScan } from "@/lib/client";
import { BrandShadesModal, type BrandShadeItem } from "@/components/BrandShadesModal";
import { TryOn, type IncomingShade } from "./TryOn";

type TabKey = "analysis" | "foundation" | "international" | "tryon" | "face" | "occasion" | "tutorials";
type ToneInfo = { hex: string; lab: Lab; undertone: Undertone; faceShape?: string | null; source: string };
type Quiz = { veins?: "blue" | "green" | "both"; jewelry?: "silver" | "gold" | "both"; sun?: "burn" | "tan" | "both"; white?: "pure" | "cream" | "both"; contrast?: Contrast };

const UNDERTONE_Q: { key: keyof Quiz; q: string; opts: [string, string][] }[] = [
  { key: "veins", q: "In daylight, the veins on your inner wrist look…", opts: [["blue", "Blue / purple"], ["green", "Green / olive"], ["both", "Hard to tell"]] },
  { key: "jewelry", q: "Which jewellery flatters you more?", opts: [["silver", "Silver"], ["gold", "Gold"], ["both", "Both equally"]] },
  { key: "sun", q: "In the sun, your skin usually…", opts: [["burn", "Burns or turns pink"], ["tan", "Tans golden"], ["both", "Burns then tans"]] },
  { key: "white", q: "Which looks better near your face?", opts: [["pure", "Bright white"], ["cream", "Cream / ivory"], ["both", "Both"]] },
  { key: "contrast", q: "Contrast between your hair, eyes and skin:", opts: [["low", "Soft / low"], ["medium", "Medium"], ["high", "Strong / high"]] },
];

function combineUndertone(photo: Undertone | null, q: Quiz): Undertone | null {
  let warm = 0, cool = 0, answered = 0;
  const vote = (v: string | undefined, warmV: string, coolV: string) => {
    if (!v) return;
    answered++;
    if (v === warmV) warm++;
    else if (v === coolV) cool++;
  };
  vote(q.veins, "green", "blue");
  vote(q.jewelry, "gold", "silver");
  vote(q.sun, "tan", "burn");
  vote(q.white, "cream", "pure");
  if (photo === "warm" || photo === "olive") warm += 1.5;
  if (photo === "cool") cool += 1.5;
  if (!answered && !photo) return null;
  if (warm - cool >= 1.5) return photo === "olive" ? "olive" : "warm";
  if (cool - warm >= 1.5) return "cool";
  return "neutral";
}

export function ColorStudio() {
  const params = useSearchParams();
  const initial = (params.get("tab") as TabKey) || "analysis";
  const [tab, setTab] = useState<TabKey>(["analysis", "foundation", "international", "tryon", "face", "occasion", "tutorials"].includes(initial) ? initial : "analysis");
  const { user } = useUser();
  const [tone, setTone] = useState<ToneInfo | null>(null);
  const [quiz, setQuiz] = useState<Quiz>({});
  const [loaded, setLoaded] = useState(false);
  const [seasonsMap, setSeasonsMap] = useState(SEASONS);
  const [faceMap, setFaceMap] = useState(FACE_SHAPES);
  const [occasionsMap, setOccasionsMap] = useState(OCCASIONS);
  const [tutorialsMap, setTutorialsMap] = useState(TUTORIALS);
  const [incomingShade, setIncomingShade] = useState<IncomingShade | null>(() => {
    const hex = params.get("shadeHex");
    const name = params.get("shadeName");
    const brand = params.get("shadeBrand");
    const cat = params.get("shadeCat");
    if (hex && name && brand && cat && ["lipstick", "blush", "foundation", "eyeshadow"].includes(cat)) {
      return {
        hex,
        shade_name: name,
        brand,
        product: params.get("shadeProduct"),
        category: cat as IncomingShade["category"],
        finish: params.get("shadeFinish"),
      };
    }
    return null;
  });

  function launchTryOnShade(shade: IncomingShade) {
    setIncomingShade(shade);
    setTab("tryon");
  }

  useEffect(() => {
    fetch("/api/content").then((r) => (r.ok ? r.json() : null)).then((d) => {
      const cs = d?.content?.color_studio;
      if (cs?.seasons) setSeasonsMap({ ...SEASONS, ...cs.seasons });
      if (cs?.faceShapes) setFaceMap({ ...FACE_SHAPES, ...cs.faceShapes });
      if (cs?.occasions) setOccasionsMap({ ...OCCASIONS, ...cs.occasions });
      if (cs?.tutorials) setTutorialsMap({ ...TUTORIALS, ...cs.tutorials });
    }).catch(() => {});
  }, []);

  // Load tone from the latest scan (account first, then this device)
  useEffect(() => {
    setQuiz(localGet<Quiz>("undertoneQuiz", {}));
    const fromScan = (s: StoredScan | null, source: string) =>
      s && s.lab_l != null && s.lab_a != null && s.lab_b != null && s.tone_hex && s.undertone
        ? { hex: s.tone_hex, lab: { L: s.lab_l, a: s.lab_a, b: s.lab_b }, undertone: s.undertone as Undertone, faceShape: s.face_shape, source }
        : null;
    (async () => {
      let t = fromScan(localGet<StoredScan | null>("latestScan", null), "your latest scan on this device");
      if (user) {
        try {
          const d = await api<{ scans: StoredScan[] }>("/api/scans");
          const withTone = d.scans.find((s) => s.lab_l != null);
          t = fromScan(withTone ?? null, "your latest saved scan") ?? t;
        } catch { /* ignore */ }
      }
      setTone(t);
      setLoaded(true);
    })();
  }, [user]);

  useEffect(() => localSet("undertoneQuiz", quiz), [quiz]);

  const undertone = combineUndertone(tone?.undertone ?? null, quiz);
  const season = undertone && tone && quiz.contrast ? seasonFor(undertone, tone.lab.L, quiz.contrast) : null;

  return (
    <div className="space-y-8">
      <Tabs<TabKey>
        value={tab}
        onChange={setTab}
        items={[
          { v: "analysis", label: "My colours" },
          { v: "foundation", label: "Foundation finder" },
          { v: "international", label: "International makeup" },
          { v: "tryon", label: "Virtual try-on" },
          { v: "face", label: "Face-shape guide" },
          { v: "occasion", label: "Occasion looks" },
          { v: "tutorials", label: "Tutorials" },
        ]}
      />
      {tab === "analysis" && (
        <Analysis loaded={loaded} tone={tone} setTone={setTone} quiz={quiz} setQuiz={setQuiz} undertone={undertone} season={season} seasonsMap={seasonsMap} />
      )}
      {tab === "foundation" && <Foundation tone={tone} onScan={() => setTab("analysis")} />}
      {tab === "international" && <InternationalMakeup tone={tone} onTryShade={launchTryOnShade} />}
      {tab === "tryon" && <TryOn season={season} tone={tone} incomingShade={incomingShade} />}
      {tab === "face" && <FaceGuide detected={(tone?.faceShape as FaceShape) ?? null} faceMap={faceMap} />}
      {tab === "occasion" && <Occasions season={season} occasionsMap={occasionsMap} seasonsMap={seasonsMap} />}
      {tab === "tutorials" && <Tutorials tutorialsMap={tutorialsMap} />}
    </div>
  );
}

function Analysis({ loaded, tone, setTone, quiz, setQuiz, undertone, season, seasonsMap }: {
  loaded: boolean; tone: ToneInfo | null; setTone: (t: ToneInfo) => void; quiz: Quiz; setQuiz: (q: Quiz) => void; undertone: Undertone | null; season: keyof typeof SEASONS | null; seasonsMap: typeof SEASONS;
}) {
  const { consent, give } = useProcessingConsent();
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const { user } = useUser();
  const [saved, setSaved] = useState<string | null>(null);

  async function onCapture(c: HTMLCanvasElement) {
    setBusy(true);
    setErr(null);
    try {
      const m = await analyzeImage(c);
      setTone({ hex: m.tone.hex, lab: m.tone.lab, undertone: m.tone.undertone, faceShape: m.faceShape, source: "the photo you just took" });
      setScanning(false);
      if (!m.quality.ok) setErr(`Photo quality: ${m.quality.issues.join(" ")}`);
    } catch (e) {
      setErr(e instanceof NoFaceError ? e.message : "The face analysis model couldn't load. Check your connection and try again — we won't guess your colours without it.");
    } finally {
      setBusy(false);
    }
  }

  async function saveLook() {
    if (!season) return;
    try {
      const S = seasonsMap[season];
      await api("/api/saved", { method: "POST", body: JSON.stringify({ kind: "look", source: "look", label: `${season} palette`, data: { season, undertone: undertone ?? "", lip: S.lipstick[0].hex, lipName: S.lipstick[0].name, blush: S.blush[0].hex, blushName: S.blush[0].name } }) });
      setSaved("Saved to My Glow.");
    } catch (e) {
      setSaved((e as Error).message);
    }
  }

  if (!loaded) return <div className="skeleton h-72" />;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Skin tone */}
        <div className="card card-pad">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Step 1</p>
              <h2 className="mt-1 text-2xl font-semibold">Your skin tone</h2>
            </div>
            {tone && <EstimateBadge />}
          </div>
          {tone && !scanning ? (
            <div className="mt-5">
              <div className="flex items-center gap-4">
                <span className="h-20 w-20 rounded-full border-4 border-white shadow-soft" style={{ background: tone.hex }} />
                <div>
                  <p className="font-display text-2xl">{itaCategory(itaOf(tone.lab))}</p>
                  <p className="text-sm text-cocoa-soft">Photo undertone: <span className="capitalize">{tone.undertone}</span> · L* {Math.round(tone.lab.L)}</p>
                  <p className="text-xs text-cocoa-soft">From {tone.source}</p>
                </div>
              </div>
              <button className="btn-ghost btn-sm mt-5" onClick={() => setScanning(true)}>Re-measure with a new photo</button>
            </div>
          ) : consent === false ? (
            <div className="mt-5"><ConsentScreen onAccept={give} purpose="measure your skin tone" /></div>
          ) : (
            <div className="mt-5 space-y-3">
              <p className="text-sm text-cocoa-soft">Take a daylight selfie to measure your skin tone. Or <Link href="/skin-scan" className="font-medium text-rose">do a full Skin Scan</Link>.</p>
              {busy ? <div className="skeleton h-40" /> : <CameraCapture onCapture={onCapture} />}
            </div>
          )}
          {err && <div className="mt-4"><Notice tone="warn">{err}</Notice></div>}
        </div>

        {/* Undertone quiz */}
        <div className="card card-pad">
          <p className="eyebrow">Step 2</p>
          <h2 className="mt-1 text-2xl font-semibold">Undertone check</h2>
          <p className="mt-1 text-sm text-cocoa-soft">Cameras and indoor light can shift colour, so a few quick questions help confirm your undertone.</p>
          <div className="mt-5 space-y-5">
            {UNDERTONE_Q.map((q) => (
              <fieldset key={q.key}>
                <legend className="mb-2 text-sm font-medium">{q.q}</legend>
                <div className="flex flex-wrap gap-2">
                  {q.opts.map(([v, label]) => (
                    <button key={v} type="button" className={quiz[q.key] === v ? "chip-on" : "chip-off"} aria-pressed={quiz[q.key] === v} onClick={() => setQuiz({ ...quiz, [q.key]: v })}>{label}</button>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      {!tone || !quiz.contrast || !undertone ? (
        <EmptyState kind="palette" title="Your palette will appear here" body="Measure your skin tone and answer the undertone questions (including contrast) to see your seasonal palette, clothing colours and makeup shades." />
      ) : season ? (
        <SeasonResult season={season} undertone={undertone} seasonsMap={seasonsMap} onSave={user ? saveLook : undefined} saved={saved} />
      ) : null}
    </div>
  );
}

function SeasonResult({ season, undertone, seasonsMap, onSave, saved }: { season: keyof typeof SEASONS; undertone: Undertone; seasonsMap: typeof SEASONS; onSave?: () => void; saved: string | null }) {
  const S = seasonsMap[season];
  return (
    <div className="space-y-6 animate-fade-up">
      <div className="overflow-hidden rounded-4xl shadow-soft">
        <div className="flex h-5">{S.palette.map((p) => <span key={p.hex} className="flex-1" style={{ background: p.hex }} />)}</div>
        <div className="bg-white p-8 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Your season</p>
              <h2 className="mt-2 text-5xl font-semibold">{season}</h2>
              <p className="mt-1 text-sm font-medium text-rose">{S.tagline} · <span className="capitalize">{undertone}</span> undertone</p>
            </div>
            <EstimateBadge />
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-cocoa-soft">{S.description}</p>
          {/* Smooth palette carousel */}
          <div className="no-scrollbar -mx-2 mt-6 flex snap-x gap-4 overflow-x-auto px-2 py-2 sm:grid sm:grid-cols-8 sm:overflow-visible">
            {S.palette.map((p) => (
              <div key={p.hex} className="shrink-0 snap-center">
                <SwatchDot {...p} size={54} />
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm"><span className="font-medium">Best metals:</span> <span className="text-cocoa-soft">{S.metals}</span></p>
          {onSave && <button className="btn-soft btn-sm mt-5" onClick={onSave}>Save this palette</button>}
          {saved && <span className="ml-3 text-xs text-cocoa-soft">{saved}</span>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card card-pad">
          <h3 className="text-xl">Clothing colours</h3>
          <p className="label mt-4">Wear near your face</p>
          <div className="flex flex-wrap gap-4">{S.clothing.best.map((p) => <SwatchDot key={p.hex} {...p} />)}</div>
          <p className="label mt-6">Go easy on</p>
          <div className="flex flex-wrap gap-4 opacity-80">{S.clothing.avoid.map((p) => <SwatchDot key={p.hex} {...p} />)}</div>
        </div>
        <div className="card card-pad">
          <h3 className="text-xl">Makeup shades</h3>
          {([["Lipstick", S.lipstick], ["Blush", S.blush], ["Eyeshadow", S.eyeshadow]] as const).map(([label, list]) => (
            <div key={label} className="mt-4">
              <p className="label">{label}</p>
              <div className="flex flex-wrap gap-2">
                {list.map((p) => <span key={p.hex} className="rounded-full px-3.5 py-1.5 text-xs font-medium shadow-soft transition-transform duration-200 hover:scale-105" style={{ background: p.hex, color: textOn(p.hex) }}>{p.name}</span>)}
              </div>
            </div>
          ))}
          <p className="mt-5 text-xs text-cocoa-soft">These are colour directions, not specific products. Try them live in the Virtual try-on tab.</p>
        </div>
      </div>
    </div>
  );
}

type Shade = { id: number; brand: string | null; product: string | null; shade_name: string | null; hex: string; deltaE: number; undertone: string | null; image_url: string | null; url: string | null };

function ShadeThumb({ hex, imageUrl, badge }: { hex: string; imageUrl?: string | null; badge?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-white shadow-soft" style={{ background: hex }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {imageUrl && !broken && <img src={imageUrl} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />}
      <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border border-white shadow-sm" style={{ background: hex }} />
      {badge && <span className="absolute left-1 top-1 rounded-full bg-rose px-1.5 py-0.5 text-[10px] font-semibold text-white">{badge}</span>}
    </span>
  );
}

function Foundation({ tone, onScan }: { tone: ToneInfo | null; onScan: () => void }) {
  const [state, setState] = useState<{ loading: boolean; hasData?: boolean; matches: Shade[]; error?: string }>({ loading: false, matches: [] });
  useEffect(() => {
    if (!tone) return;
    setState({ loading: true, matches: [] });
    api<{ hasData: boolean; matches: Shade[] }>("/api/shades", { method: "POST", body: JSON.stringify(tone.lab) })
      .then((d) => setState({ loading: false, hasData: d.hasData, matches: d.matches }))
      .catch((e) => setState({ loading: false, matches: [], error: e.code === "NO_DB" ? "NO_DB" : e.message }));
  }, [tone]);

  if (!tone) return (
    <div className="card card-pad text-center">
      <h2 className="text-2xl">Measure your skin tone first</h2>
      <p className="mt-2 text-sm text-cocoa-soft">The foundation finder compares your measured skin colour with real shade data.</p>
      <button className="btn-primary mt-5" onClick={onScan}>Measure my tone</button>
    </div>
  );
  if (state.loading) return <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-28" />)}</div>;
  if (state.error === "NO_DB" || state.hasData === false)
    return <EmptyState title="No shade data yet" body="The foundation shade database hasn't been loaded. Once the skin_tones dataset is imported, your closest shades will appear here." />;
  if (state.error) return <Notice tone="error">{state.error}</Notice>;
  if (!state.matches.length) return <EmptyState title="No close shades found" body="None of the shades in our dataset are close to your measured tone. Try re-measuring in daylight." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="h-12 w-12 rounded-full border-4 border-white shadow-soft" style={{ background: tone.hex }} />
          <div><p className="font-medium">Your measured tone</p><p className="text-xs text-cocoa-soft">Closest shades ranked by colour difference (ΔE)</p></div>
        </div>
        <EstimateBadge />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.matches.map((m, i) => (
          <div key={m.id} className="card flex items-center gap-4 p-5">
            <ShadeThumb hex={m.hex} imageUrl={m.image_url} badge={i < 3 ? `#${i + 1}` : undefined} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{m.brand ?? "Unknown brand"}</p>
              <p className="truncate text-sm text-cocoa-soft">{[m.product, m.shade_name].filter(Boolean).join(" · ") || m.hex}</p>
              <div className="mt-1 flex items-center justify-between gap-2 text-xs text-cocoa-soft">
                <span>ΔE {m.deltaE}{m.deltaE < 5 ? " · very close" : m.deltaE < 10 ? " · close" : ""}</span>
                {m.url && /^https?:\/\//.test(m.url) && <a href={m.url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-rose">View ↗</a>}
              </div>
            </div>
          </div>
        ))}
      </div>
      <Notice>Always swatch 2–3 shades on your jawline in daylight before buying. Screen colours and lighting differ from real life.</Notice>
    </div>
  );
}

function FaceGuide({ detected, faceMap }: { detected: FaceShape | null; faceMap: typeof FACE_SHAPES }) {
  const [shape, setShape] = useState<FaceShape>(detected ?? "Oval");
  const g = faceMap[shape];
  return (
    <div className="space-y-6">
      <div className="card card-pad">
        <p className="text-sm text-cocoa-soft">{detected ? <>Your scan estimated <strong className="text-cocoa">{detected}</strong>. You can pick another shape if it doesn&apos;t look right.</> : "Choose your face shape, or run a Skin Scan to estimate it."}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(FACE_SHAPES) as FaceShape[]).map((s) => <button key={s} className={shape === s ? "chip-on" : "chip-off"} onClick={() => setShape(s)}>{s}{s === detected ? " ✦" : ""}</button>)}
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-4xl bg-rose p-8 text-white shadow-glow">
          <p className="text-xs uppercase tracking-widest text-white/80">{shape} face</p>
          <p className="mt-3 font-display text-2xl leading-snug">{g.summary}</p>
        </div>
        <div className="grid gap-4">
          {([["Contour", g.contour], ["Blush", g.blush], ["Brows", g.brows], ["Lips", g.lips]] as const).map(([t, b]) => (
            <div key={t} className="card p-5"><p className="label">{t}</p><p className="text-sm">{b}</p></div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Occasions({ season, occasionsMap, seasonsMap }: { season: keyof typeof SEASONS | null; occasionsMap: typeof OCCASIONS; seasonsMap: typeof SEASONS }) {
  const [occ, setOcc] = useState<OccasionKey>("everyday");
  const o = occasionsMap[occ];
  const S = season ? seasonsMap[season] : null;
  const picks = useMemo(() => {
    if (!S) return null;
    const idx = { everyday: 0, university: 0, party: 2, wedding: 3 }[occ] % S.lipstick.length;
    return { lip: S.lipstick[idx], blush: S.blush[occ === "party" || occ === "wedding" ? Math.min(2, S.blush.length - 1) : 0], eye: S.eyeshadow[occ === "everyday" || occ === "university" ? 0 : 1] };
  }, [S, occ]);
  return (
    <div className="space-y-6">
      <Tabs<OccasionKey> value={occ} onChange={setOcc} items={(Object.keys(occasionsMap) as OccasionKey[]).map((k) => ({ v: k, label: occasionsMap[k].title }))} />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="card card-pad">
          <h2 className="text-3xl font-semibold">{o.title} look</h2>
          <p className="mt-1 text-sm text-cocoa-soft">{o.vibe}</p>
          <ol className="mt-6 space-y-3">
            {o.steps.map((s, i) => (
              <li key={s} className="flex gap-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blush text-sm font-semibold text-rose">{i + 1}</span><span className="pt-1 text-sm">{s}</span></li>
            ))}
          </ol>
        </div>
        <div className="card card-pad">
          <h3 className="text-xl">Your shades for this look</h3>
          {picks ? (
            <div className="mt-5 space-y-4">
              {([["Lips", picks.lip], ["Cheeks", picks.blush], ["Eyes", picks.eye]] as const).map(([l, p]) => (
                <div key={l} className="flex items-center gap-3"><span className="h-10 w-10 rounded-full border-2 border-white shadow-soft" style={{ background: p.hex }} /><span><span className="label mb-0">{l}</span><span className="text-sm">{p.name}</span></span></div>
              ))}
              <p className="text-xs text-cocoa-soft">From your {season} palette.</p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-cocoa-soft">Complete <strong>My colours</strong> to get shade picks for each occasion.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Tutorials({ tutorialsMap }: { tutorialsMap: typeof TUTORIALS }) {
  const [open, setOpen] = useState<TutorialKey>("beginner");
  return (
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <div className="grid gap-3">
        {(Object.keys(tutorialsMap) as TutorialKey[]).map((k) => (
          <button key={k} onClick={() => setOpen(k)} className={`card flex items-center justify-between p-5 text-left transition ${open === k ? "border-rose ring-2 ring-rose-light" : "hover:shadow-glow"}`}>
            <span><span className="block font-display text-xl">{tutorialsMap[k].title}</span><span className="text-xs text-cocoa-soft">{tutorialsMap[k].steps.length} steps · {tutorialsMap[k].duration}</span></span>
            <span className={`h-3 w-3 rounded-full ${open === k ? "bg-rose" : "bg-rose-light"}`} />
          </button>
        ))}
      </div>
      <div className="card card-pad">
        <p className="eyebrow">Tutorial</p>
        <h2 className="mt-1 text-3xl font-semibold">{tutorialsMap[open].title}</h2>
        <ol className="mt-6 space-y-4">
          {tutorialsMap[open].steps.map((s, i) => (
            <li key={s} className="flex gap-4 rounded-2xl bg-cream p-4"><span className="font-display text-2xl leading-none text-rose">{String(i + 1).padStart(2, "0")}</span><span className="text-sm leading-relaxed">{s}</span></li>
          ))}
        </ol>
      </div>
    </div>
  );
}

type IntlShade = { id: number; brand: string | null; product: string | null; shade_name: string | null; hex: string; lightness: number; lab_a: number; lab_b: number; undertone: string | null; image_url: string | null; url: string | null };
type IntlMakeupProd = { id: number; source: "products"; name: string; brand: string | null; category: string | null; image_url: string | null; url: string | null };

function MakeupProdImage({ imageUrl, label }: { imageUrl: string | null; label: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className="flex h-48 w-full items-center justify-center overflow-hidden bg-gradient-to-b from-white via-white to-[#FFF8F2]/60 p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {imageUrl && !broken ? (
        <img
          src={imageUrl}
          alt={label}
          className="h-full max-h-40 w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blush/70 font-display text-2xl text-rose">
          {label.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

function InternationalMakeup({ tone, onTryShade }: { tone: ToneInfo | null; onTryShade: (s: IncomingShade) => void }) {
  const { user } = useUser();
  const [mode, setMode] = useState<"shades" | "products">("shades");
  const [shadeTarget, setShadeTarget] = useState<{ brand: string; product: string } | null>(null);
  const [brands, setBrands] = useState<string[]>([]);
  const [brand, setBrand] = useState("");
  const [undertone, setUndertone] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [shades, setShades] = useState<IntlShade[] | null>(null);
  const [prods, setProds] = useState<IntlMakeupProd[] | null>(null);
  const [prodCat, setProdCat] = useState("");
  const [luxuryOnly, setLuxuryOnly] = useState(true);
  const [prodQ, setProdQ] = useState("");
  const [prodPage, setProdPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState<Record<number, string>>({});

  const loadShades = async (nextPage = 0, append = false) => {
    setBusy(true);
    const sp = new URLSearchParams();
    if (brand) sp.set("brand", brand);
    if (undertone) sp.set("undertone", undertone);
    if (q.trim()) sp.set("q", q.trim());
    if (nextPage > 0) sp.set("page", String(nextPage));
    try {
      const d = await api<{ hasData: boolean; brands: string[]; shades: IntlShade[] }>(`/api/shades?${sp}`);
      if (d.brands.length) setBrands(d.brands);
      setPage(nextPage);
      setShades((prev) => (append && prev ? [...prev, ...d.shades] : d.shades));
    } catch {
      setShades([]);
    } finally {
      setBusy(false);
    }
  };

  const loadProducts = async (nextPage = 0, append = false) => {
    setBusy(true);
    const sp = new URLSearchParams({ scope: luxuryOnly ? "intl_makeup" : "global" });
    if (prodCat) sp.set("category", prodCat);
    else if (!luxuryOnly) sp.set("category", "makeup");
    if (prodQ.trim()) sp.set("q", prodQ.trim());
    if (nextPage > 0) sp.set("page", String(nextPage));
    try {
      const d = await api<{ items: IntlMakeupProd[] }>(`/api/products?${sp}`);
      setProdPage(nextPage);
      setProds((prev) => (append && prev ? [...prev, ...d.items] : d.items));
    } catch {
      setProds([]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (mode === "shades") loadShades(0, false);
    else loadProducts(0, false);
  }, [mode, brand, undertone, prodCat, luxuryOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveProd(p: IntlMakeupProd, kind: "product" | "wishlist") {
    if (!user) { setSavedMsg((m) => ({ ...m, [p.id]: "Log in to save" })); return; }
    try {
      await api("/api/saved", { method: "POST", body: JSON.stringify({ kind, source: "products", ref_id: p.id, label: `${p.brand ? p.brand + " · " : ""}${p.name}`.slice(0, 160), data: {} }) });
      setSavedMsg((m) => ({ ...m, [p.id]: kind === "wishlist" ? "Wishlisted" : "Saved" }));
    } catch (e) {
      setSavedMsg((m) => ({ ...m, [p.id]: (e as Error).message }));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button type="button" onClick={() => setMode("shades")} className={mode === "shades" ? "chip-on" : "chip-off"}>Foundation shades (6,800+)</button>
          <button type="button" onClick={() => setMode("products")} className={mode === "products" ? "chip-on" : "chip-off"}>Lip, blush &amp; makeup</button>
        </div>
        <p className="text-xs text-cocoa-soft">Real global brands from The Pudding &amp; Open Beauty Facts</p>
      </div>

      {mode === "shades" ? (
        <>
          <form onSubmit={(e) => { e.preventDefault(); loadShades(0, false); }} className="card card-pad grid gap-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
            <div>
              <label className="label" htmlFor="intl-brand">International brand</label>
              <select id="intl-brand" className="input" value={brand} onChange={(e) => setBrand(e.target.value)}>
                <option value="">All brands ({brands.length || "60+"})</option>
                {brands.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="intl-tone">Undertone</label>
              <select id="intl-tone" className="input" value={undertone} onChange={(e) => setUndertone(e.target.value)}>
                <option value="">All undertones</option>
                <option value="warm">Warm</option>
                <option value="cool">Cool</option>
                <option value="neutral">Neutral</option>
                <option value="olive">Olive</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="intl-q">Shade or product</label>
              <input id="intl-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} placeholder="e.g. Fenty, MAC, Ivory" />
            </div>
            <button className="btn-primary" disabled={busy}>{busy ? "Loading…" : "Search"}</button>
          </form>

          {!shades ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-28" />)}</div> : shades.length === 0 ? (
            <EmptyState title="No shades match" body="Try another brand, undertone or keyword." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shades.map((s) => {
                  const de = tone ? Math.round(deltaE(tone.lab, { L: s.lightness, a: s.lab_a, b: s.lab_b }) * 10) / 10 : null;
                  return (
                    <div key={s.id} className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-glow">
                      <ShadeThumb hex={s.hex} imageUrl={s.image_url} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs uppercase tracking-wider text-rose">{s.brand ?? "Brand"}</p>
                        <p className="truncate font-medium">{s.product ?? "Foundation"}</p>
                        <p className="line-clamp-1 text-xs text-cocoa-soft">{s.shade_name ?? s.hex}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                          {s.undertone && <span className="rounded-full bg-blush px-2 py-0.5 capitalize text-rose">{s.undertone}</span>}
                          <span className="rounded-full bg-cream px-2 py-0.5 text-cocoa-soft">{s.hex}</span>
                          {de != null && <span className="rounded-full bg-cream px-2 py-0.5 text-cocoa">ΔE {de}</span>}
                          <button
                            type="button"
                            onClick={() =>
                              onTryShade({
                                brand: s.brand ?? "Foundation",
                                product: s.product,
                                shade_name: s.shade_name ?? s.hex,
                                category: "foundation",
                                hex: s.hex,
                              })
                            }
                            className="ml-auto rounded-full bg-blush px-2.5 py-0.5 font-medium text-rose hover:bg-rose hover:text-white"
                          >
                            Try on
                          </button>
                          {s.url && /^https?:\/\//.test(s.url) && <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-rose">View ↗</a>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {shades.length >= (page + 1) * 24 && (
                <div className="flex justify-center">
                  <button type="button" onClick={() => loadShades(page + 1, true)} disabled={busy} className="btn-ghost">{busy ? "Loading…" : "Load more shades"}</button>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {([["", "All Makeup"], ["lipstick", "Lipstick"], ["foundation", "Foundation"], ["blush", "Blush"], ["bronzer", "Bronzer"], ["eyeshadow", "Eyeshadow"], ["concealer", "Concealer"]] as const).map(([v, label]) => (
                <button key={v || "all"} type="button" onClick={() => setProdCat(v)} className={prodCat === v ? "chip-on" : "chip-off"}>{label}</button>
              ))}
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setLuxuryOnly(true)} className={luxuryOnly ? "chip-on" : "chip-off"}>High-end luxury</button>
              <button type="button" onClick={() => setLuxuryOnly(false)} className={!luxuryOnly ? "chip-on" : "chip-off"}>All international</button>
            </div>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); loadProducts(0, false); }} className="card card-pad flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="label" htmlFor="mk-q">Search international makeup</label>
              <input id="mk-q" className="input" value={prodQ} onChange={(e) => setProdQ(e.target.value)} maxLength={80} placeholder="e.g. Dior, Chanel, Charlotte Tilbury, NARS, Fenty Beauty, MAC" />
            </div>
            <button className="btn-primary" disabled={busy}>{busy ? "Searching…" : "Search makeup"}</button>
          </form>
          {!prods ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-36" />)}</div> : prods.length === 0 ? (
            <EmptyState title="No high-end products found yet" body="No matching luxury makeup items were found for this filter in the current database. Try 'All Makeup' or import more luxury makeup CSV data via scripts/import-csv.mjs." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {prods.map((p) => (
                  <article key={p.id} className="group flex flex-col overflow-hidden rounded-3xl border border-rose-light/60 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-rose/40 hover:shadow-glow">
                    <MakeupProdImage imageUrl={p.image_url} label={`${p.brand ?? ""} ${p.name}`.trim()} />
                    <div className="flex flex-1 flex-col border-t border-rose-light/40 p-5">
                      <p className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-rose">{p.brand ?? "International"}</p>
                      <p className="mt-1 line-clamp-2 font-display text-lg font-medium leading-snug text-cocoa">{p.name}</p>
                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                        <button type="button" onClick={() => saveProd(p, "product")} className="btn-soft btn-sm">Save</button>
                        <button type="button" onClick={() => saveProd(p, "wishlist")} className="btn-ghost btn-sm">Wishlist</button>
                        {p.brand && (
                          <button type="button" onClick={() => setShadeTarget({ brand: p.brand!, product: p.name })} className="btn-ghost btn-sm text-rose">
                            Shades · Try on
                          </button>
                        )}
                        {p.url && /^https?:\/\//.test(p.url) && <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="ml-auto text-xs font-medium text-rose hover:underline">View ↗</a>}
                      </div>
                      {savedMsg[p.id] && <p className="mt-2 text-xs text-cocoa-soft">{savedMsg[p.id]}</p>}
                    </div>
                  </article>
                ))}
              </div>
              {prods.length >= (prodPage + 1) * 24 && (
                <div className="flex justify-center">
                  <button type="button" onClick={() => loadProducts(prodPage + 1, true)} disabled={busy} className="btn-ghost">{busy ? "Loading…" : "Load more makeup"}</button>
                </div>
              )}
            </>
          )}
        </>
      )}
      {shadeTarget && (
        <BrandShadesModal
          brand={shadeTarget.brand}
          product={shadeTarget.product}
          onClose={() => setShadeTarget(null)}
          onDirectTryOn={(s: BrandShadeItem) => onTryShade(s)}
        />
      )}
    </div>
  );
}
