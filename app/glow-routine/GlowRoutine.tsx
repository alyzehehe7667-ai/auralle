"use client";
import { useEffect, useMemo, useState } from "react";
import { ACTIVES, CONCERN_CARE, CONFLICTS, buildRoutine, type Concern, type RoutineStep, type SkinType } from "@/lib/beauty-data";
import { api, localGet, localSet, type StoredScan } from "@/lib/client";
import { useUser } from "@/components/UserProvider";
import { Notice, Tabs } from "@/components/ui";
import { CelebrationBurst } from "@/components/Motion";
import { MoonDecor, SunDecor } from "@/components/CuteGraphics";
import { CheckIcon, TrashIcon } from "@/components/icons";

const SKIN_TYPES: SkinType[] = ["oily", "dry", "combination", "normal", "sensitive"];
const CONCERNS: { v: Concern; label: string }[] = [
  { v: "acne", label: "Acne" }, { v: "dry", label: "Dryness" }, { v: "oily", label: "Oiliness" }, { v: "sensitive", label: "Sensitivity" },
  { v: "pigmentation", label: "Dark spots" }, { v: "redness", label: "Redness" }, { v: "texture", label: "Texture" },
];
const today = () => new Date().toLocaleDateString("en-CA");

export function GlowRoutine() {
  const { user, loading } = useUser();
  const [skinType, setSkinType] = useState<SkinType>("normal");
  const [concerns, setConcerns] = useState<Concern[]>([]);
  const [source, setSource] = useState<string>("your selection");
  const [done, setDone] = useState<string[]>([]);
  const [care, setCare] = useState<keyof typeof CONCERN_CARE>("acne");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [careMap, setCareMap] = useState(CONCERN_CARE);
  const [conflictRules, setConflictRules] = useState(CONFLICTS);

  useEffect(() => {
    fetch("/api/content").then((r) => (r.ok ? r.json() : null)).then((d) => {
      const g = d?.content?.glow_routine;
      if (g?.concernCare) setCareMap({ ...CONCERN_CARE, ...g.concernCare });
      if (Array.isArray(g?.conflicts) && g.conflicts.length) setConflictRules(g.conflicts);
    }).catch(() => {});
  }, []);

  // Prefill from profile → latest scan
  useEffect(() => {
    if (loading) return;
    (async () => {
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
        } catch { /* fall back */ }
      }
      if (!st && scan) {
        st = scan.skin_type as SkinType;
        cs = scan.concerns.map((c) => c.key) as Concern[];
        setSource("your latest Skin Scan on this device");
      }
      if (st) setSkinType(st);
      setConcerns(cs.filter((c) => CONCERNS.some((x) => x.v === c)));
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

  const routine = useMemo(() => buildRoutine(skinType, concerns), [skinType, concerns]);
  const total = routine.am.length + routine.pm.length;
  const doneCount = [...routine.am, ...routine.pm].filter((s) => done.includes(s.key)).length;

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
    if (!user) { setSaveMsg("Log in to save routines to My Glow."); return; }
    setSaveMsg("Saving…");
    try {
      const label = `${skinType.charAt(0).toUpperCase() + skinType.slice(1)} routine${concerns.length ? ` · ${concerns.slice(0, 3).join(", ")}` : ""}`;
      await api("/api/saved", {
        method: "POST",
        body: JSON.stringify({
          kind: "routine",
          source: "routine",
          label: label.slice(0, 160),
          data: {
            skinType,
            concerns: concerns.join(", "),
            amSteps: routine.am.map((s) => s.step).join(" → ").slice(0, 1100),
            pmSteps: routine.pm.map((s) => s.step).join(" → ").slice(0, 1100),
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
      {/* Personalise */}
      <div className="card card-pad">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Personalise your routine</h2>
            <p className="text-sm text-cocoa-soft">Pre-filled from {source}. Adjust anytime.</p>
          </div>
        </div>
        <p className="label mt-5">Skin type</p>
        <div className="flex flex-wrap gap-2">{SKIN_TYPES.map((t) => <button key={t} className={skinType === t ? "chip-on capitalize" : "chip-off capitalize"} onClick={() => setSkinType(t)}>{t}</button>)}</div>
        <p className="label mt-5">Concerns</p>
        <div className="flex flex-wrap gap-2">
          {CONCERNS.map((c) => {
            const on = concerns.includes(c.v);
            return <button key={c.v} className={on ? "chip-on" : "chip-off"} aria-pressed={on} onClick={() => setConcerns(on ? concerns.filter((x) => x !== c.v) : [...concerns, c.v])}>{c.label}</button>;
          })}
        </div>
      </div>

      {/* Routine + checklist */}
      <div className="relative">
        <CelebrationBurst active={doneCount === total && total > 0} />
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Today&apos;s checklist</p>
            <h2 className="mt-1 text-3xl font-semibold">Your glow routine</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="h-2.5 w-40 overflow-hidden rounded-full bg-blush"><div className="h-full w-full origin-left rounded-full bg-rose transition-transform duration-500" style={{ transform: `scaleX(${total ? doneCount / total : 0})` }} /></div>
            <span className="text-sm text-cocoa-soft">{doneCount}/{total} done</span>
            {doneCount === total && total > 0 && <span className="animate-msg-in rounded-full bg-rose px-3 py-1 text-xs font-medium text-white">✦ All done!</span>}
            <button type="button" onClick={saveRoutine} className="btn-soft btn-sm">Save routine</button>
            {saveMsg && <span className="text-xs text-rose">{saveMsg}</span>}
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <RoutineCard title="Morning" subtitle="Protect & brighten" icon={<SunDecor />} steps={routine.am} done={done} onToggle={toggle} tint="from-[#FFF1E6] to-white" />
          <RoutineCard title="Night" subtitle="Repair & renew" icon={<MoonDecor />} steps={routine.pm} done={done} onToggle={toggle} tint="from-blush to-white" />
        </div>
        <p className="mt-4 text-xs text-cocoa-soft">
          {user ? "Your checklist is saved to your account." : "Your checklist is saved on this device. Log in to keep it across devices."} This is general guidance, not medical advice. Introduce one new product at a time and patch test.
        </p>
      </div>

      <WeatherTips />

      {/* Concern care */}
      <div>
        <p className="eyebrow">Concern-wise care</p>
        <h2 className="mt-1 text-3xl font-semibold">Care for your concerns</h2>
        <div className="mt-5"><Tabs value={care} onChange={setCare} items={(Object.keys(careMap) as (keyof typeof CONCERN_CARE)[]).map((k) => ({ v: k, label: careMap[k].title }))} /></div>
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <div className="rounded-4xl bg-rose p-7 text-white shadow-glow">
            <h3 className="text-2xl text-white">{careMap[care].title} skin</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/90">{careMap[care].intro}</p>
            <p className="mt-5 text-xs uppercase tracking-widest text-white/75">Ingredients to look for</p>
            <div className="mt-2 flex flex-wrap gap-2">{careMap[care].ingredients.map((i) => <span key={i} className="rounded-full bg-white/20 px-3 py-1 text-xs">{i}</span>)}</div>
          </div>
          <div className="card card-pad"><h4 className="text-lg">Do</h4><ul className="mt-3 space-y-2 text-sm">{careMap[care].do.map((d) => <li key={d} className="flex gap-2"><CheckIcon width={18} height={18} className="shrink-0 text-rose" />{d}</li>)}</ul></div>
          <div className="card card-pad"><h4 className="text-lg">Avoid</h4><ul className="mt-3 space-y-2 text-sm">{careMap[care].avoid.map((d) => <li key={d} className="flex gap-2"><span className="shrink-0 text-cocoa-soft">✕</span>{d}</li>)}</ul></div>
        </div>
        <p className="mt-4 text-xs text-cocoa-soft">For painful, cystic or persistent acne, or skin that stays irritated, please see a dermatologist.</p>
      </div>

      <ConflictChecker rules={conflictRules} />
    </div>
  );
}

function RoutineCard({ title, subtitle, icon, steps, done, onToggle, tint }: { title: string; subtitle: string; icon: React.ReactNode; steps: RoutineStep[]; done: string[]; onToggle: (k: string) => void; tint: string }) {
  return (
    <div className={`rounded-4xl border border-rose-light/50 bg-gradient-to-b ${tint} p-6 shadow-soft transition-transform duration-200 hover:-translate-y-0.5 sm:p-8`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-soft">{icon}</span>
          <div><h3 className="text-2xl">{title}</h3><p className="text-xs text-cocoa-soft">{subtitle}</p></div>
        </div>
      </div>
      <ol className="mt-6 space-y-3">
        {steps.map((s, i) => {
          const on = done.includes(s.key);
          return (
            <li key={s.key}>
              <button onClick={() => onToggle(s.key)} className={`flex w-full gap-4 rounded-2xl border bg-white p-4 text-left transition ${on ? "border-rose/40" : "border-transparent hover:border-rose-light"}`} aria-pressed={on}>
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${on ? "border-rose bg-rose text-white" : "border-rose-light text-transparent"}`}><CheckIcon width={15} height={15} /></span>
                <span className="min-w-0">
                  <span className={`block font-medium ${on ? "text-cocoa-soft line-through" : ""}`}><span className="mr-1 text-rose">{i + 1}.</span> {s.step}</span>
                  <span className="mt-0.5 block text-xs text-cocoa-soft">{s.why}</span>
                  <span className="mt-1.5 inline-block rounded-full bg-blush px-2.5 py-0.5 text-[11px] text-rose">Look for: {s.look}</span>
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
    setW({ place, temp: Math.round(d.current.temperature_2m), humidity: Math.round(d.current.relative_humidity_2m), uv: Math.round((d.current.uv_index ?? 0) * 10) / 10, code: d.current.weather_code });
  }

  async function byCity(e: React.FormEvent) {
    e.preventDefault();
    const q = city.trim().slice(0, 60);
    if (!q) return;
    setState("loading"); setMsg(null);
    try {
      const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1`).then((r) => r.json());
      const r = g.results?.[0];
      if (!r) { setState("error"); setMsg("We couldn't find that city."); return; }
      await load(r.latitude, r.longitude, `${r.name}${r.country ? ", " + r.country : ""}`);
      setState("idle");
    } catch { setState("error"); setMsg("Weather is unavailable right now. Please try again."); }
  }

  function byLocation() {
    if (!navigator.geolocation) { setMsg("Location isn't available in this browser — search for your city instead."); return; }
    setState("loading"); setMsg(null);
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        try { await load(p.coords.latitude, p.coords.longitude, "your location"); setState("idle"); }
        catch { setState("error"); setMsg("Weather is unavailable right now. Please try again."); }
      },
      () => { setState("error"); setMsg("Location permission was denied — search for your city instead."); },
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
          <button onClick={byLocation} className="mt-3 text-sm font-medium text-rose" disabled={state === "loading"}>Use my location</button>
          {msg && <div className="mt-3"><Notice tone="warn">{msg}</Notice></div>}
        </div>
        <div>
          {state === "loading" ? <div className="skeleton h-48" /> : w ? (
            <div className="animate-fade-up">
              <p className="text-sm text-cocoa-soft">Now in <span className="font-medium text-cocoa">{w.place}</span></p>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {[["Temp", `${w.temp}°C`], ["Humidity", `${w.humidity}%`], ["UV index", `${w.uv}`]].map(([l, v]) => (
                  <div key={l} className="rounded-2xl bg-blush p-4 text-center"><p className="text-[11px] uppercase tracking-wider text-cocoa-soft">{l}</p><p className="font-display text-2xl">{v}</p></div>
                ))}
              </div>
              <ul className="mt-4 space-y-2 text-sm">{weatherTips(w).map((t) => <li key={t} className="flex gap-2 rounded-2xl bg-cream px-4 py-2.5"><span className="text-rose">✦</span>{t}</li>)}</ul>
            </div>
          ) : (
            <div className="flex h-full min-h-40 items-center justify-center rounded-3xl border border-dashed border-rose-light p-6 text-center text-sm text-cocoa-soft">Choose a city or share your location to see today&apos;s tips.</div>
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

  const detected = items.map((it) => ({ ...it, actives: ACTIVES.filter((a) => a.match.test(it.text) || a.match.test(it.name)).map((a) => a.key) }));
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
    setName(""); setText("");
  }
  const label = (k: string) => ACTIVES.find((a) => a.key === k)?.label.split(" (")[0] ?? k;

  return (
    <div className="card card-pad">
      <p className="eyebrow">Routine conflict checker</p>
      <h2 className="mt-1 text-3xl font-semibold">Do my products clash?</h2>
      <p className="mt-2 text-sm text-cocoa-soft">Add the products you use with their ingredient list (from the label). We detect active ingredients and flag combinations that commonly irritate when used in the same routine.</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={add} className="space-y-3">
          <input className="input" placeholder="Product name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label="Product name" />
          <textarea className="input min-h-28" placeholder="Paste the ingredient list, e.g. Aqua, Glycolic Acid, …" value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} aria-label="Ingredients" />
          <div className="flex flex-wrap items-center gap-2">
            {(["AM", "PM", "Both"] as const).map((x) => <button type="button" key={x} className={when === x ? "chip-on" : "chip-off"} onClick={() => setWhen(x)}>{x === "Both" ? "AM & PM" : x}</button>)}
            <button className="btn-primary ml-auto" disabled={!name.trim() || !text.trim()}>Add product</button>
          </div>
        </form>
        <div className="space-y-2">
          {detected.length === 0 && <p className="rounded-2xl border border-dashed border-rose-light p-6 text-center text-sm text-cocoa-soft">No products added yet.</p>}
          {detected.map((d) => (
            <div key={d.id} className="flex items-start justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium">{d.name} <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-[11px] text-cocoa-soft">{d.when === "Both" ? "AM & PM" : d.when}</span></p>
                <p className="mt-1 text-xs text-cocoa-soft">{d.actives.length ? `Actives: ${d.actives.map(label).join(", ")}` : "No common actives detected"}</p>
              </div>
              <button onClick={() => setItems(items.filter((i) => i.id !== d.id))} aria-label={`Remove ${d.name}`} className="text-cocoa-soft hover:text-rose"><TrashIcon width={18} height={18} /></button>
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
                <p className="text-sm font-semibold">{r.level === "avoid" ? "Avoid together" : "Use with caution"} · {r.slot}: {label(r.a)} + {label(r.b)}</p>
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
