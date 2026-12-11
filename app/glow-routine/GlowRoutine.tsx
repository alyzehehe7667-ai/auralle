"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ACTIVES, CONCERN_CARE, CONFLICTS, type Concern, type SkinType } from "@/lib/beauty-data";
import {
  DOCTOR_NOTICE_TEXT,
  EXPANDED_CONCERNS,
  ROUTINE_MODES,
  buildExpandedRoutine,
  type ExpandedStep,
  type RoutineGroup,
  type RoutineMode,
} from "@/lib/routines-data";
import { api, localGet, localSet, type StoredScan } from "@/lib/client";
import { useUser } from "@/components/UserProvider";
import { Notice, Tabs } from "@/components/ui";
import { CelebrationBurst } from "@/components/Motion";
import { MoonDecor, SunDecor } from "@/components/CuteGraphics";
import { CheckIcon, SparkleIcon, TrashIcon } from "@/components/icons";

const SKIN_TYPES: SkinType[] = ["oily", "dry", "combination", "normal", "sensitive"];
const today = () => new Date().toLocaleDateString("en-CA");

type DbMatch = {
  id: number;
  source: "products" | "pakistani_products";
  name: string;
  brand: string | null;
  category: string | null;
  price: number | null;
  currency: string | null;
  image_url: string | null;
  url: string | null;
  matched?: string[];
};

export function GlowRoutine() {
  const { user, loading } = useUser();
  const [mode, setMode] = useState<RoutineMode>("daily");
  const [skinType, setSkinType] = useState<SkinType>("normal");
  const [glassVariant, setGlassVariant] = useState<"oily" | "dry" | "sensitive">("dry");
  const [concerns, setConcerns] = useState<Concern[]>([]);
  const [source, setSource] = useState<string>("your selection");
  const [done, setDone] = useState<string[]>([]);
  const [care, setCare] = useState<keyof typeof CONCERN_CARE>("acne");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [careMap, setCareMap] = useState(CONCERN_CARE);
  const [conflictRules, setConflictRules] = useState(CONFLICTS);
  const [dbMatches, setDbMatches] = useState<DbMatch[] | null>(null);
  const [loadingDb, setLoadingDb] = useState(false);

  useEffect(() => {
    fetch("/api/content")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const g = d?.content?.glow_routine;
        if (g?.concernCare) setCareMap({ ...CONCERN_CARE, ...g.concernCare });
        if (Array.isArray(g?.conflicts) && g.conflicts.length) setConflictRules(g.conflicts);
      })
      .catch(() => {});
  }, []);

  // Prefill from URL query params (from Skin Scan) -> profile -> latest scan
  useEffect(() => {
    if (loading) return;
    (async () => {
      const sp = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const urlSkin = sp?.get("skinType") as SkinType | null;
      const urlConcerns = (sp?.get("concerns") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter((c) => EXPANDED_CONCERNS.some((x) => x.v === c)) as Concern[];
      if (urlSkin && SKIN_TYPES.includes(urlSkin)) {
        setSkinType(urlSkin);
        setGlassVariant(urlSkin === "oily" ? "oily" : urlSkin === "sensitive" ? "sensitive" : "dry");
        if (urlConcerns.length) setConcerns(urlConcerns);
        setSource("your Skin Scan report");
        const firstUrl = urlConcerns.find((c) => c in CONCERN_CARE) as keyof typeof CONCERN_CARE | undefined;
        if (firstUrl) setCare(firstUrl);
        return;
      }

      const scan = localGet<StoredScan | null>("latestScan", null);
      let st: SkinType | null = null;
      let cs: Concern[] = [];
      if (user) {
        try {
          const [{ profile }, { scans }] = await Promise.all([
            api<{ profile: { skin_type: SkinType | null; skin_concerns: string[] } }>("/api/profile"),
            api<{ scans: StoredScan[] }>("/api/scans"),
          ]);
          st = profile.skin_type ?? (scans[0]?.skin_type as SkinType) ?? null;
          cs = (profile.skin_concerns?.length ? profile.skin_concerns : scans[0]?.concerns.map((c) => c.key) ?? []) as Concern[];
          if (st) setSource("your Beauty Profile and saved scans");
        } catch {
          /* fall back */
        }
      }
      if (!st && scan) {
        st = scan.skin_type as SkinType;
        cs = scan.concerns.map((c) => c.key) as Concern[];
        setSource("your latest Skin Scan on this device");
      }
      if (st) {
        setSkinType(st);
        setGlassVariant(st === "oily" ? "oily" : st === "sensitive" ? "sensitive" : "dry");
      }
      setConcerns(cs.filter((c) => EXPANDED_CONCERNS.some((x) => x.v === c)));
      const first = cs.find((c) => c in CONCERN_CARE) as keyof typeof CONCERN_CARE | undefined;
      if (first) setCare(first);
    })();
  }, [user, loading]);

  // Load today's checklist
  useEffect(() => {
    if (loading) return;
    if (user) api<{ done: string[] }>(`/api/checklist?date=${today()}`).then((d) => setDone(d.done)).catch(() => setDone([]));
    else setDone(localGet<string[]>(`checklist:${today()}`, []));
  }, [user, loading]);

  const plan = useMemo(
    () => buildExpandedRoutine(mode, skinType, concerns, glassVariant),
    [mode, skinType, concerns, glassVariant]
  );

  // Fetch real matching database products (never invented)
  useEffect(() => {
    let active = true;
    setLoadingDb(true);
    const sp = new URLSearchParams();
    if (plan.dbQuery.concern) sp.set("concern", plan.dbQuery.concern);
    if (plan.dbQuery.category) sp.set("category", plan.dbQuery.category);
    fetch(`/api/products?${sp}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        setDbMatches(Array.isArray(d?.items) ? d.items.slice(0, 6) : []);
      })
      .catch(() => {
        if (active) setDbMatches([]);
      })
      .finally(() => {
        if (active) setLoadingDb(false);
      });
    return () => {
      active = false;
    };
  }, [plan.dbQuery.concern, plan.dbQuery.category]);

  const allSteps = useMemo(() => plan.groups.flatMap((g) => g.steps), [plan]);
  const total = allSteps.length;
  const doneCount = allSteps.filter((s) => done.includes(s.key)).length;

  async function toggle(key: string) {
    const isDone = done.includes(key);
    const next = isDone ? done.filter((k) => k !== key) : [...done, key];
    setDone(next);
    if (user) {
      try {
        await api("/api/checklist", { method: "POST", body: JSON.stringify({ date: today(), step_key: key, done: !isDone }) });
      } catch {
        setDone(done);
      }
    } else localSet(`checklist:${today()}`, next);
  }

  async function saveRoutine() {
    if (!user) {
      setSaveMsg("Log in to save routines to My Glow.");
      return;
    }
    setSaveMsg("Saving…");
    try {
      const modeName = ROUTINE_MODES.find((m) => m.id === mode)?.label ?? mode;
      const label = `${modeName} (${skinType})${concerns.length ? ` · ${concerns.slice(0, 2).join(", ")}` : ""}`;
      await api("/api/saved", {
        method: "POST",
        body: JSON.stringify({
          kind: "routine",
          source: "routine",
          label: label.slice(0, 160),
          data: {
            mode,
            skinType,
            concerns: concerns.join(", "),
            amSteps: plan.groups[0]?.steps.map((s) => s.step).join(" → ").slice(0, 1100) ?? "",
            pmSteps: plan.groups[1]?.steps.map((s) => s.step).join(" → ").slice(0, 1100) ?? "",
          },
        }),
      });
      setSaveMsg("Saved to My Glow!");
    } catch (e) {
      setSaveMsg((e as Error).message);
    }
  }

  return (
    <div className="space-y-10">
      {/* Routine Mode Selector + Personalise */}
      <div className="card card-pad space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Choose your routine</p>
            <h2 className="mt-1 text-2xl font-semibold">Personalise your glow plan</h2>
            <p className="text-sm text-cocoa-soft">Pre-filled from {source}. Pick a routine type, skin type and concerns anytime.</p>
          </div>
        </div>

        {/* Routine mode pills */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Routine modes">
          {ROUTINE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => {
                setMode(m.id);
                setSaveMsg(null);
              }}
              className={mode === m.id ? "tab-on" : "tab-off border border-rose-light/60 bg-white"}
            >
              {m.label}
              {m.badge && (
                <span className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${mode === m.id ? "bg-white/25 text-white" : "bg-blush text-rose"}`}>
                  {m.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {mode === "glass_skin" ? (
          <div className="rounded-3xl border border-rose-light/70 bg-cream/70 p-4">
            <p className="label">Korean Glass Skin version</p>
            <div className="flex flex-wrap gap-2">
              {(["oily", "dry", "sensitive"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setGlassVariant(v)}
                  className={glassVariant === v ? "chip-on capitalize" : "chip-off capitalize"}
                >
                  {v} skin
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-cocoa-soft">
              Korean Glass Skin focuses on gentle layered hydration, a healthy barrier and consistency. Real skin naturally has pores and texture — results vary by individual skin and climate.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="label">Skin type</p>
              <div className="flex flex-wrap gap-2">
                {SKIN_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={skinType === t ? "chip-on capitalize" : "chip-off capitalize"}
                    onClick={() => {
                      setSkinType(t);
                      setGlassVariant(t === "oily" ? "oily" : t === "sensitive" ? "sensitive" : "dry");
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="label">Concerns</p>
              <div className="flex flex-wrap gap-2">
                {EXPANDED_CONCERNS.map((c) => {
                  const on = concerns.includes(c.v);
                  return (
                    <button
                      key={c.v}
                      type="button"
                      className={on ? "chip-on" : "chip-off"}
                      aria-pressed={on}
                      onClick={() => setConcerns(on ? concerns.filter((x) => x !== c.v) : [...concerns, c.v])}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Special Brightening Safety Warning Banner */}
      {plan.warningBanner && (
        <div className="rounded-3xl border border-[#EAB8B8] bg-[#FDF1F1] p-5 shadow-soft" role="alert">
          <p className="text-sm font-semibold text-[#8A2E2E]">⚠ {plan.warningBanner.title}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6E2A2A]">{plan.warningBanner.body}</p>
        </div>
      )}

      {/* Routine + Dynamic Checklist */}
      <div className="relative">
        <CelebrationBurst active={doneCount === total && total > 0} />
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Today&apos;s checklist</p>
            <h2 className="mt-1 text-3xl font-semibold">{plan.heading}</h2>
            <p className="mt-1 max-w-2xl text-sm text-cocoa-soft">{plan.intro}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="h-2.5 w-40 overflow-hidden rounded-full bg-blush" aria-label="Routine completion progress">
              <div
                className="h-full w-full origin-left rounded-full bg-rose transition-transform duration-500"
                style={{ transform: `scaleX(${total ? doneCount / total : 0})` }}
              />
            </div>
            <span className="text-sm text-cocoa-soft">
              {doneCount}/{total} done
            </span>
            {doneCount === total && total > 0 && (
              <span className="animate-msg-in rounded-full bg-rose px-3 py-1 text-xs font-medium text-white">✦ All done!</span>
            )}
            <button type="button" onClick={saveRoutine} className="btn-soft btn-sm">
              Save routine
            </button>
            {saveMsg && <span className="text-xs text-rose">{saveMsg}</span>}
          </div>
        </div>

        <div className={`grid gap-6 ${plan.groups.length > 1 ? "lg:grid-cols-2" : "lg:grid-cols-1"}`}>
          {plan.groups.map((group) => (
            <RoutineCard key={group.id} group={group} done={done} onToggle={toggle} />
          ))}
        </div>

        {/* Safety Rules & Alternate-Night Schedule */}
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="card card-pad">
            <p className="eyebrow">Safe layering &amp; habit rules</p>
            <ul className="mt-3 space-y-2 text-sm text-cocoa">
              {plan.safetyNotes.map((note) => (
                <li key={note} className="flex gap-2.5">
                  <span className="mt-0.5 text-rose">✦</span>
                  <span className="leading-relaxed">{note}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card card-pad flex flex-col justify-between">
            {plan.alternateSchedule ? (
              <div>
                <p className="eyebrow">Suggested alternate-night schedule</p>
                <p className="mt-1 text-xs text-cocoa-soft">Never stack retinol and strong AHA/BHA acids on the same evening.</p>
                <div className="mt-3 space-y-2">
                  {plan.alternateSchedule.map((row) => (
                    <div key={row.night} className="flex flex-col gap-0.5 rounded-2xl bg-cream px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:gap-3">
                      <span className="shrink-0 font-semibold text-rose">{row.night}</span>
                      <span className="text-cocoa">{row.focus}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <p className="eyebrow">Ingredient-first approach</p>
                <p className="mt-2 text-sm leading-relaxed text-cocoa-soft">
                  Focus on the ingredient types and product categories listed on each step first. Consistent gentle care beats expensive or overcrowded routines.
                </p>
              </div>
            )}
            <p className="mt-4 rounded-2xl bg-blush/60 px-4 py-2.5 text-xs text-cocoa-soft">
              <strong>Disclaimer:</strong> General skincare guidance only — not a medical diagnosis or prescription. See a qualified dermatologist for persistent, painful, or sudden skin issues.
            </p>
          </div>
        </div>
      </div>

      {/* Real Database Products (never invented) */}
      <div className="card card-pad">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">From Auralle&apos;s product database</p>
            <h2 className="mt-1 text-2xl font-semibold">Real matching products ({plan.dbQuery.label})</h2>
            <p className="mt-1 text-xs text-cocoa-soft">
              Ingredient types come first. Below are real items found in our database whose listed ingredients match this routine — never invented brands or prices.
            </p>
          </div>
          <Link href="/beauty-shelf" className="btn-ghost btn-sm">
            Explore full Beauty Shelf →
          </Link>
        </div>

        {loadingDb ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-28" />
            ))}
          </div>
        ) : !dbMatches || dbMatches.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-cream px-4 py-5 text-center text-sm text-cocoa-soft">
            No matching named products found in the database for this specific filter yet — use the ingredient types listed in each step above when shopping.
          </p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dbMatches.map((p) => (
              <div key={`${p.source}-${p.id}`} className="flex items-start gap-3 rounded-2xl border border-rose-light/50 bg-cream/60 p-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blush">
                  {p.image_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={p.image_url} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="font-display text-lg text-rose">{(p.brand ?? p.name).charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] uppercase tracking-wider text-rose">{p.brand ?? "Listed brand"}</p>
                  <p className="line-clamp-2 text-sm font-medium text-cocoa">{p.name}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="rounded-full bg-white px-2 py-0.5 text-cocoa-soft">
                      {p.price != null ? `${p.currency ?? ""} ${p.price.toLocaleString()}` : p.source === "pakistani_products" ? "Pakistani brand" : "International"}
                    </span>
                    {p.matched?.[0] && <span className="rounded-full bg-blush px-2 py-0.5 text-rose">{p.matched[0]}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <WeatherTips />

      {/* Concern care */}
      <div>
        <p className="eyebrow">Concern-wise care</p>
        <h2 className="mt-1 text-3xl font-semibold">Care for your concerns</h2>
        <div className="mt-5">
          <Tabs value={care} onChange={setCare} items={(Object.keys(careMap) as (keyof typeof CONCERN_CARE)[]).map((k) => ({ v: k, label: careMap[k].title }))} />
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <div className="rounded-4xl bg-rose p-7 text-white shadow-glow">
            <h3 className="text-2xl text-white">{careMap[care].title} skin</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/90">{careMap[care].intro}</p>
            <p className="mt-5 text-xs uppercase tracking-widest text-white/75">Ingredients to look for</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {careMap[care].ingredients.map((i) => (
                <span key={i} className="rounded-full bg-white/20 px-3 py-1 text-xs">
                  {i}
                </span>
              ))}
            </div>
          </div>
          <div className="card card-pad">
            <h4 className="text-lg">Do</h4>
            <ul className="mt-3 space-y-2 text-sm">
              {careMap[care].do.map((d) => (
                <li key={d} className="flex gap-2">
                  <CheckIcon width={18} height={18} className="shrink-0 text-rose" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
          <div className="card card-pad">
            <h4 className="text-lg">Avoid</h4>
            <ul className="mt-3 space-y-2 text-sm">
              {careMap[care].avoid.map((d) => (
                <li key={d} className="flex gap-2">
                  <span className="shrink-0 text-cocoa-soft">✕</span>
                  {d}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-4 text-xs text-cocoa-soft">For painful, cystic or persistent acne, melasma, or skin that stays irritated, please see a dermatologist.</p>
      </div>

      <ConflictChecker rules={conflictRules} />
    </div>
  );
}

function RoutineCard({ group, done, onToggle }: { group: RoutineGroup; done: string[]; onToggle: (k: string) => void }) {
  const iconNode = group.icon === "sun" ? <SunDecor /> : group.icon === "moon" ? <MoonDecor /> : <SparkleIcon className="text-rose" width={22} height={22} />;
  return (
    <div className={`rounded-4xl border border-rose-light/50 bg-gradient-to-b ${group.tint} p-6 shadow-soft transition-transform duration-200 hover:-translate-y-0.5 sm:p-8`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-soft">{iconNode}</span>
          <div>
            <h3 className="text-2xl">{group.title}</h3>
            <p className="text-xs text-cocoa-soft">{group.subtitle}</p>
          </div>
        </div>
      </div>
      <ol className="mt-6 space-y-3">
        {group.steps.map((s: ExpandedStep, i: number) => {
          const on = done.includes(s.key);
          return (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => onToggle(s.key)}
                className={`flex w-full gap-4 rounded-2xl border bg-white p-4 text-left transition ${on ? "border-rose/40" : "border-transparent hover:border-rose-light"}`}
                aria-pressed={on}
              >
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${on ? "border-rose bg-rose text-white" : "border-rose-light text-transparent"}`}>
                  <CheckIcon width={15} height={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cocoa-soft">
                      {s.category}
                    </span>
                    {s.timing && (
                      <span className="rounded-full bg-blush/70 px-2 py-0.5 text-[10px] font-medium text-rose">
                        {s.timing}
                      </span>
                    )}
                  </span>
                  <span className={`mt-1 block font-medium ${on ? "text-cocoa-soft line-through" : ""}`}>
                    <span className="mr-1 text-rose">{i + 1}.</span> {s.step}
                  </span>
                  <span className="mt-0.5 block text-xs text-cocoa-soft">{s.why}</span>
                  <span className="mt-1.5 inline-block rounded-full bg-blush px-2.5 py-0.5 text-[11px] text-rose">
                    Look for: {s.look}
                  </span>
                  {s.doctorNotice && (
                    <span className="mt-2 block rounded-xl border border-[#F2D3B3] bg-[#FFF7EE] px-2.5 py-1.5 text-[11px] font-medium text-[#7A4B1F]">
                      ⓘ {DOCTOR_NOTICE_TEXT}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

type Weather = { place: string; temp: number; humidity: number; uv: number; code: number };

function weatherTips(w: Weather) {
  const tips: string[] = [];
  if (w.uv >= 8) tips.push(`UV is very high (${w.uv}). Use SPF 50, reapply every 2 hours outdoors, and wear a hat or seek shade at midday.`);
  else if (w.uv >= 3) tips.push(`UV is moderate to high (${w.uv}). SPF 30+ is a must, reapply if you're outdoors.`);
  else tips.push(`UV is low (${w.uv}), but daily SPF still protects against long-term damage.`);
  if (w.humidity >= 70) tips.push("High humidity: switch to a gel moisturiser and blot instead of re-washing midday.");
  if (w.humidity <= 35) tips.push("Dry air: add a hydrating serum and a richer moisturiser; use lip balm.");
  if (w.temp >= 32) tips.push("It's hot: choose sweat-resistant sunscreen and lightweight, long-wear makeup.");
  if (w.temp <= 10) tips.push("It's cold: cleanse gently with lukewarm water and protect your barrier with ceramides.");
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(w.code)) tips.push("Rainy: waterproof mascara and a setting spray will help your look last.");
  return tips;
}

function WeatherTips() {
  const [city, setCity] = useState("");
  const [w, setW] = useState<Weather | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [msg, setMsg] = useState<string | null>(null);

  async function load(lat: number, lon: number, place: string) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,uv_index&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("weather");
    const d = await res.json();
    setW({
      place,
      temp: Math.round(d.current.temperature_2m),
      humidity: Math.round(d.current.relative_humidity_2m),
      uv: Math.round((d.current.uv_index ?? 0) * 10) / 10,
      code: d.current.weather_code,
    });
  }

  async function byCity(e: React.FormEvent) {
    e.preventDefault();
    const q = city.trim().slice(0, 60);
    if (!q) return;
    setState("loading");
    setMsg(null);
    try {
      const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1`).then((r) => r.json());
      const r = g.results?.[0];
      if (!r) {
        setState("error");
        setMsg("We couldn't find that city.");
        return;
      }
      await load(r.latitude, r.longitude, `${r.name}${r.country ? ", " + r.country : ""}`);
      setState("idle");
    } catch {
      setState("error");
      setMsg("Weather is unavailable right now. Please try again.");
    }
  }

  function byLocation() {
    if (!navigator.geolocation) {
      setMsg("Location isn't available in this browser — search for your city instead.");
      return;
    }
    setState("loading");
    setMsg(null);
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        try {
          await load(p.coords.latitude, p.coords.longitude, "your location");
          setState("idle");
        } catch {
          setState("error");
          setMsg("Weather is unavailable right now. Please try again.");
        }
      },
      () => {
        setState("error");
        setMsg("Location permission was denied — search for your city instead.");
      },
      { timeout: 10000 }
    );
  }

  return (
    <div className="card card-pad">
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="eyebrow">Weather-based tips</p>
          <h2 className="mt-1 text-3xl font-semibold">Skin forecast</h2>
          <p className="mt-2 text-sm text-cocoa-soft">Live UV, humidity and temperature from Open-Meteo, turned into skincare tips.</p>
          <form onSubmit={byCity} className="mt-5 flex gap-2">
            <input className="input" placeholder="Search a city, e.g. Lahore" value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} aria-label="City" />
            <button className="btn-primary shrink-0" disabled={state === "loading"}>Go</button>
          </form>
          <button onClick={byLocation} className="mt-3 text-sm font-medium text-rose" disabled={state === "loading"}>
            Use my location
          </button>
          {msg && <div className="mt-3"><Notice tone="warn">{msg}</Notice></div>}
        </div>
        <div>
          {state === "loading" ? (
            <div className="skeleton h-48" />
          ) : w ? (
            <div className="animate-fade-up">
              <p className="text-sm text-cocoa-soft">
                Now in <span className="font-medium text-cocoa">{w.place}</span>
              </p>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {[
                  ["Temp", `${w.temp}°C`],
                  ["Humidity", `${w.humidity}%`],
                  ["UV index", `${w.uv}`],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-2xl bg-blush p-4 text-center">
                    <p className="text-[11px] uppercase tracking-wider text-cocoa-soft">{l}</p>
                    <p className="font-display text-2xl">{v}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {weatherTips(w).map((t) => (
                  <li key={t} className="flex gap-2 rounded-2xl bg-cream px-4 py-2.5">
                    <span className="text-rose">✦</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex h-full min-h-40 items-center justify-center rounded-3xl border border-dashed border-rose-light p-6 text-center text-sm text-cocoa-soft">
              Choose a city or share your location to see today&apos;s tips.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type Item = { id: number; name: string; text: string; when: "AM" | "PM" | "Both" };

function ConflictChecker({ rules }: { rules: typeof CONFLICTS }) {
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [when, setWhen] = useState<Item["when"]>("PM");

  useEffect(() => setItems(localGet<Item[]>("conflictItems", [])), []);
  useEffect(() => localSet("conflictItems", items), [items]);

  const detected = items.map((it) => ({
    ...it,
    actives: ACTIVES.filter((a) => a.match.test(it.text) || a.match.test(it.name)).map((a) => a.key),
  }));
  const results = useMemo(() => {
    const out: { a: string; b: string; level: string; why: string; fix: string; slot: string; products: string }[] = [];
    for (const slot of ["AM", "PM"] as const) {
      const inSlot = detected.filter((d) => d.when === slot || d.when === "Both");
      for (const c of rules) {
        const pa = inSlot.filter((d) => d.actives.includes(c.a));
        const pb = inSlot.filter((d) => d.actives.includes(c.b));
        if (pa.length && pb.length) out.push({ ...c, slot, products: [...new Set([...pa, ...pb].map((p) => p.name))].join(" + ") });
      }
    }
    return out;
  }, [detected, rules]);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !text.trim()) return;
    setItems([...items, { id: Date.now(), name: name.trim().slice(0, 80), text: text.trim().slice(0, 3000), when }]);
    setName("");
    setText("");
  }
  const label = (k: string) => ACTIVES.find((a) => a.key === k)?.label.split(" (")[0] ?? k;

  return (
    <div className="card card-pad">
      <p className="eyebrow">Routine conflict checker</p>
      <h2 className="mt-1 text-3xl font-semibold">Do my products clash?</h2>
      <p className="mt-2 text-sm text-cocoa-soft">
        Add the products you use with their ingredient list (from the label). We detect active ingredients and flag combinations that commonly irritate when used in the same routine.
      </p>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={add} className="space-y-3">
          <input className="input" placeholder="Product name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label="Product name" />
          <textarea className="input min-h-28" placeholder="Paste the ingredient list, e.g. Aqua, Glycolic Acid, …" value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} aria-label="Ingredients" />
          <div className="flex flex-wrap items-center gap-2">
            {(["AM", "PM", "Both"] as const).map((x) => (
              <button type="button" key={x} className={when === x ? "chip-on" : "chip-off"} onClick={() => setWhen(x)}>
                {x === "Both" ? "AM & PM" : x}
              </button>
            ))}
            <button className="btn-primary ml-auto" disabled={!name.trim() || !text.trim()}>
              Add product
            </button>
          </div>
        </form>
        <div className="space-y-2">
          {detected.length === 0 && (
            <p className="rounded-2xl border border-dashed border-rose-light p-6 text-center text-sm text-cocoa-soft">No products added yet.</p>
          )}
          {detected.map((d) => (
            <div key={d.id} className="flex items-start justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium">
                  {d.name}{" "}
                  <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-[11px] text-cocoa-soft">
                    {d.when === "Both" ? "AM & PM" : d.when}
                  </span>
                </p>
                <p className="mt-1 text-xs text-cocoa-soft">{d.actives.length ? `Actives: ${d.actives.map(label).join(", ")}` : "No common actives detected"}</p>
              </div>
              <button onClick={() => setItems(items.filter((i) => i.id !== d.id))} aria-label={`Remove ${d.name}`} className="text-cocoa-soft hover:text-rose">
                <TrashIcon width={18} height={18} />
              </button>
            </div>
          ))}
        </div>
      </div>
      {detected.length >= 2 && (
        <div className="mt-6 space-y-3">
          {results.length === 0 ? (
            <Notice>No known conflicts found between these products. Still introduce new products one at a time.</Notice>
          ) : (
            results.map((r, i) => (
              <div key={i} className={`rounded-2xl border p-4 ${r.level === "avoid" ? "border-[#F3C9C9] bg-[#FDECEC]" : "border-[#F2D3B3] bg-[#FFF3E6]"}`}>
                <p className="text-sm font-semibold">
                  {r.level === "avoid" ? "Avoid together" : "Use with caution"} · {r.slot}: {label(r.a)} + {label(r.b)}
                </p>
                <p className="mt-1 text-xs text-cocoa-soft">{r.products}</p>
                <p className="mt-2 text-sm">{r.why}</p>
                <p className="mt-1 text-sm font-medium text-rose">Tip: {r.fix}</p>
              </div>
            ))
          )}
        </div>
      )}
      <p className="mt-4 text-xs text-cocoa-soft">Your product list is kept on this device only.</p>
    </div>
  );
}
