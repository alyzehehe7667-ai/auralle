"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/UserProvider";
import { EmptyState, EstimateBadge, LoginPrompt, Notice, Tabs } from "@/components/ui";
import { Reveal } from "@/components/Motion";
import { TrashIcon, UploadIcon } from "@/components/icons";
import { api, type StoredScan } from "@/lib/client";
import { textOn } from "@/lib/color";

type Scan = StoredScan & { id: number };
type Entry = { id: number; entry_date: string; skin_feel: string | null; notes: string };
type Photo = { id: number; kind: "before" | "after" | "progress"; note: string | null; taken_on: string; admin_consent?: boolean; admin_consent_at?: string | null };
type Saved = { id: number; kind: "product" | "look" | "wishlist" | "routine"; source: string; ref_id: number | null; label: string; data: Record<string, string | number | null> };

const fmt = (d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function MyGlow() {
  const { user, loading, db } = useUser();
  if (loading) return <div className="skeleton h-72" />;
  if (!db) return <EmptyState title="Database not connected" body="My Glow needs the database to store your progress. Add DATABASE_URL and run the migrations." />;
  if (!user) return <LoginPrompt what="see your progress" />;
  return <Dashboard name={user.name} />;
}

function Dashboard({ name }: { name: string }) {
  const [scans, setScans] = useState<Scan[] | null>(null);
  const [checks, setChecks] = useState<{ done: string[]; history: { check_date: string; n: number }[] } | null>(null);
  const [tab, setTab] = useState<"progress" | "journal" | "photos" | "saved">("progress");

  useEffect(() => {
    api<{ scans: Scan[] }>("/api/scans").then((d) => setScans(d.scans)).catch(() => setScans([]));
    api<{ done: string[]; history: { check_date: string; n: number }[] }>(`/api/checklist?date=${new Date().toLocaleDateString("en-CA")}`).then(setChecks).catch(() => setChecks(null));
  }, []);

  const latest = scans?.[0];
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-4xl bg-rose p-7 text-white shadow-glow">
          <p className="text-sm text-white/80">Welcome back</p>
          <p className="mt-1 font-display text-3xl text-white">{name.split(" ")[0]} ✦</p>
          <p className="mt-3 text-sm text-white/85">{scans?.length ? `${scans.length} saved scan${scans.length > 1 ? "s" : ""}` : "No saved scans yet"}</p>
        </div>
        <div className="card p-7">
          <p className="label">Latest skin type</p>
          {latest ? <><p className="font-display text-3xl capitalize">{latest.skin_type}</p><p className="text-xs text-cocoa-soft">{fmt(latest.created_at)}</p></> : <Link href="/skin-scan" className="font-medium text-rose">Do your first scan →</Link>}
        </div>
        <div className="card p-7">
          <p className="label">Routine today</p>
          <p className="font-display text-3xl">{checks?.done.length ?? 0} <span className="text-base text-cocoa-soft">steps done</span></p>
          <div className="mt-3 flex gap-1" aria-label="Last 14 days">
            {Array.from({ length: 14 }).map((_, i) => {
              const d = new Date(Date.now() - (13 - i) * 86400000).toLocaleDateString("en-CA");
              const n = checks?.history.find((h) => h.check_date === d)?.n ?? 0;
              return <span key={d} title={`${d}: ${n}`} className="animate-msg-in h-6 flex-1 rounded-md transition-transform duration-150 hover:scale-110" style={{ animationDelay: `${i * 35}ms`, background: n === 0 ? "#FCE8EF" : n < 3 ? "#F6D5E2" : "#AD456F" }} />;
            })}
          </div>
          <Link href="/glow-routine" className="mt-3 inline-block text-xs font-medium text-rose">Open checklist →</Link>
        </div>
      </div>

      <Tabs value={tab} onChange={setTab} items={[{ v: "progress", label: "Progress" }, { v: "journal", label: "Journal" }, { v: "photos", label: "Before & after" }, { v: "saved", label: "Saved & wishlist" }]} />
      {tab === "progress" && <Progress scans={scans} />}
      {tab === "journal" && <Journal />}
      {tab === "photos" && <Photos />}
      {tab === "saved" && <SavedItems />}
    </div>
  );
}

// ---------- Progress ----------
const SERIES = [
  { key: "oiliness", label: "Oiliness", color: "#AD456F" },
  { key: "dryness", label: "Dryness", color: "#C9A06B" },
  { key: "redness", label: "Redness", color: "#E8848F" },
  { key: "unevenness", label: "Unevenness", color: "#49333B" },
] as const;

function Progress({ scans }: { scans: Scan[] | null }) {
  if (!scans) return <div className="skeleton h-72" />;
  if (scans.length === 0) return <EmptyState kind="progress" title="No progress yet" body="Save results after a Skin Scan and your progress will be charted here over time." action={{ href: "/skin-scan", label: "Start a Skin Scan" }} />;
  const data = [...scans].reverse();
  const W = 640, H = 220, P = 28;
  const x = (i: number) => (data.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (data.length - 1));
  const y = (v: number) => H - P - (v / 100) * (H - 2 * P);
  const first = data[0], last = data[data.length - 1];
  return (
    <Reveal className="space-y-6">
      <div className="card card-pad">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold">Skin progress</h2>
          <EstimateBadge />
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs">{SERIES.map((s) => <span key={s.key} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>)}</div>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label="Skin metrics over time">
          {[0, 25, 50, 75, 100].map((v) => <g key={v}><line x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke="#F6D5E2" strokeDasharray="3 4" /><text x={4} y={y(v) + 4} fontSize="10" fill="#7A6168">{v}</text></g>)}
          {SERIES.map((s) => {
            const pts = data.map((d, i) => (d[s.key] == null ? null : [x(i), y(d[s.key] as number)])).filter(Boolean) as number[][];
            if (!pts.length) return null;
            return (
              <g key={s.key}>
                <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke={s.color} strokeWidth="2" />)}
              </g>
            );
          })}
        </svg>
        <div className="mt-2 flex justify-between text-[11px] text-cocoa-soft"><span>{fmt(first.created_at)}</span><span>{fmt(last.created_at)}</span></div>
        {data.length > 1 && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SERIES.map((s) => {
              const a = first[s.key], b = last[s.key];
              if (a == null || b == null) return <div key={s.key} className="rounded-2xl bg-cream p-3 text-center"><p className="text-[11px] uppercase text-cocoa-soft">{s.label}</p><p className="text-sm">—</p></div>;
              const d = (b as number) - (a as number);
              return <div key={s.key} className="rounded-2xl bg-cream p-3 text-center"><p className="text-[11px] uppercase text-cocoa-soft">{s.label}</p><p className="font-display text-xl">{d > 0 ? "+" : ""}{d}</p></div>;
            })}
          </div>
        )}
        <p className="mt-4 text-xs text-cocoa-soft">Changes between scans can come from lighting and camera differences, not only your skin. Scan in the same spot and light each time.</p>
      </div>
      <div className="card card-pad">
        <h3 className="text-xl">Scan history</h3>
        <ul className="mt-4 divide-y divide-rose-light/40">
          {scans.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <span className="flex items-center gap-3">{s.tone_hex && <span className="h-7 w-7 rounded-full border-2 border-white shadow-soft" style={{ background: s.tone_hex }} />}<span><span className="font-medium capitalize">{s.skin_type}</span><span className="block text-xs text-cocoa-soft">{fmt(s.created_at)}</span></span></span>
              <span className="flex flex-wrap gap-1.5">{s.concerns.map((c) => <span key={c.key} className="rounded-full bg-blush px-2.5 py-0.5 text-[11px] text-rose">{c.label}</span>)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}

// ---------- Journal ----------
const FEELS = ["great", "good", "okay", "dry", "oily", "irritated", "breakout"] as const;

function Journal() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [notes, setNotes] = useState("");
  const [feel, setFeel] = useState<string | null>(null);
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => api<{ entries: Entry[] }>("/api/journal").then((d) => setEntries(d.entries)).catch(() => setEntries([])), []);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await api("/api/journal", { method: "POST", body: JSON.stringify({ notes, skin_feel: feel, entry_date: date }) });
      setNotes(""); setFeel(null); load();
    } catch (e) { setErr((e as Error).message); }
  }
  async function del(id: number) {
    await api(`/api/journal?id=${id}`, { method: "DELETE" }).catch(() => {});
    load();
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <form onSubmit={add} className="card card-pad h-fit space-y-4">
        <h2 className="text-2xl font-semibold">New journal entry</h2>
        <div><label className="label" htmlFor="jd">Date</label><input id="jd" type="date" className="input" value={date} max={new Date().toLocaleDateString("en-CA")} onChange={(e) => setDate(e.target.value)} /></div>
        <div><p className="label">How does your skin feel?</p><div className="flex flex-wrap gap-2">{FEELS.map((f) => <button type="button" key={f} className={feel === f ? "chip-on capitalize" : "chip-off capitalize"} onClick={() => setFeel(feel === f ? null : f)}>{f}</button>)}</div></div>
        <div><label className="label" htmlFor="jn">Notes</label><textarea id="jn" className="input min-h-32" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="New products, sleep, water, how your skin reacted…" /></div>
        {err && <Notice tone="error">{err}</Notice>}
        <button className="btn-primary w-full" disabled={!notes.trim()}>Add entry</button>
      </form>
      <div className="space-y-3">
        {!entries ? <div className="skeleton h-48" /> : entries.length === 0 ? <EmptyState kind="journal" title="Your journal is empty" body="Write how your skin feels and what you used. Over time you'll spot what works for you." /> :
          entries.map((e) => (
            <div key={e.id} className="notebook-paper animate-msg-in rounded-3xl border border-rose-light/60 p-5 pl-12 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-xs font-medium uppercase tracking-wider text-rose">✦ {fmt(e.entry_date)}</p>{e.skin_feel && <span className="mt-1 inline-block rounded-full bg-blush px-2.5 py-0.5 text-[11px] capitalize text-rose">{e.skin_feel}</span>}</div>
                <button onClick={() => del(e.id)} aria-label="Delete entry" className="text-cocoa-soft hover:text-rose"><TrashIcon width={18} height={18} /></button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{e.notes}</p>
            </div>
          ))}
      </div>
    </div>
  );
}

// ---------- Before & after photos ----------
async function compress(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85));
  } finally { URL.revokeObjectURL(url); }
}

function Photos() {
  const [consent, setConsent] = useState<boolean | null>(null);
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [kind, setKind] = useState<"before" | "after">("before");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pair, setPair] = useState<{ before?: number; after?: number }>({});
  const [split, setSplit] = useState(50);
  const [shareAdmin, setShareAdmin] = useState(false);

  const load = useCallback(() => api<{ photos: Photo[] }>("/api/photos").then((d) => {
    setPhotos(d.photos);
    setPair({ before: d.photos.find((p) => p.kind === "before")?.id, after: d.photos.find((p) => p.kind === "after")?.id });
  }).catch(() => setPhotos([])), []);
  useEffect(() => {
    api<{ profile: { photo_consent: boolean } }>("/api/profile").then((d) => setConsent(d.profile.photo_consent)).catch(() => setConsent(false));
    load();
  }, [load]);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr(null); setBusy(true);
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please choose a JPEG, PNG or WebP image.");
      const blob = await compress(file);
      const fd = new FormData();
      fd.append("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      fd.append("kind", kind);
      fd.append("admin_consent", String(shareAdmin));
      const res = await fetch("/api/photos", { method: "POST", body: fd });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Upload failed.");
      setShareAdmin(false);
      load();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function del(id: number) {
    if (!confirm("Delete this photo permanently?")) return;
    await api(`/api/photos/${id}`, { method: "DELETE" }).catch(() => {});
    load();
  }
  async function toggleAdminConsent(p: Photo) {
    const next = !p.admin_consent;
    await api(`/api/photos/${p.id}`, { method: "PATCH", body: JSON.stringify({ admin_consent: next }) }).catch(() => {});
    load();
  }

  if (consent === null || !photos) return <div className="skeleton h-64" />;
  if (!consent) return (
    <div className="card card-pad text-center">
      <h2 className="text-2xl">Photo saving is off</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-cocoa-soft">To keep before & after photos, turn on photo saving in your Beauty Profile. Photos are private to you, never used for AI training, and you can delete them anytime.</p>
      <Link href="/profile#privacy" className="btn-primary mt-5">Go to privacy settings</Link>
    </div>
  );

  const before = photos.filter((p) => p.kind !== "after");
  const after = photos.filter((p) => p.kind !== "before");
  return (
    <div className="space-y-6">
      <div className="card card-pad space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-2xl font-semibold">Add a photo</h2><p className="text-sm text-cocoa-soft">Private to you by default. Same light and angle gives the fairest comparison.</p></div>
          <div className="flex items-center gap-2">
            {(["before", "after"] as const).map((k) => <button key={k} className={kind === k ? "chip-on capitalize" : "chip-off capitalize"} onClick={() => setKind(k)}>{k}</button>)}
            <label className={`btn-primary cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}><UploadIcon width={16} height={16} /> {busy ? "Uploading…" : "Upload"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} /></label>
          </div>
        </div>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-rose-light/60 bg-cream/70 px-3.5 py-2.5 text-xs text-cocoa-soft">
          <input type="checkbox" checked={shareAdmin} onChange={(e) => setShareAdmin(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#AD456F]" />
          <span>I agree to share this selected photo with Auralle&apos;s administrator for platform support and management purposes.</span>
        </label>
      </div>
      {err && <Notice tone="error">{err}</Notice>}
      {photos.length === 0 ? <EmptyState kind="photos" title="No photos yet" body="Upload a “before” photo now and an “after” photo in a few weeks to see your progress." /> : (
        <>
          {pair.before && pair.after && (
            <div className="card p-4">
              <div className="relative mx-auto aspect-[3/4] max-w-md select-none overflow-hidden rounded-[1.5rem] bg-blush">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/photos/${pair.after}`} alt="After" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/photos/${pair.before}`} alt="Before" className="h-full w-full object-cover" />
                </div>
                <div className="absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${split}%` }} />
                <span className="absolute left-3 top-3 rounded-full bg-white/85 px-3 py-1 text-xs font-medium">Before</span>
                <span className="absolute right-3 top-3 rounded-full bg-rose px-3 py-1 text-xs font-medium text-white">After</span>
              </div>
              <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} className="mx-auto mt-4 block w-full max-w-md accent-[#AD456F]" aria-label="Compare slider" />
              <div className="mx-auto mt-3 grid max-w-md grid-cols-2 gap-3">
                <select className="input" value={pair.before} onChange={(e) => setPair({ ...pair, before: Number(e.target.value) })} aria-label="Before photo">{before.map((p) => <option key={p.id} value={p.id}>{p.kind} · {fmt(p.taken_on)}</option>)}</select>
                <select className="input" value={pair.after} onChange={(e) => setPair({ ...pair, after: Number(e.target.value) })} aria-label="After photo">{after.map((p) => <option key={p.id} value={p.id}>{p.kind} · {fmt(p.taken_on)}</option>)}</select>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((p) => (
              <div key={p.id} className="card overflow-hidden p-3 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-glow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/photos/${p.id}`} alt={`${p.kind} photo`} className="aspect-square w-full rounded-2xl border border-rose-light/40 object-cover" loading="lazy" />
                <div className="flex items-center justify-between px-1 pt-2.5 text-xs"><span><span className="font-medium capitalize text-rose">{p.kind}</span><span className="block text-cocoa-soft">{fmt(p.taken_on)}</span></span><button onClick={() => del(p.id)} aria-label="Delete photo" className="text-cocoa-soft hover:text-rose"><TrashIcon width={17} height={17} /></button></div>
                <div className="mt-2 flex items-center justify-between border-t border-rose-light/40 px-1 pt-2 text-[11px]">
                  <span className={`rounded-full px-2 py-0.5 font-medium ${p.admin_consent ? "bg-blush text-rose" : "bg-cream text-cocoa-soft"}`}>{p.admin_consent ? "Shared with admin" : "Private"}</span>
                  <button type="button" onClick={() => toggleAdminConsent(p)} className="text-rose underline hover:opacity-80">
                    {p.admin_consent ? "Withdraw sharing" : "Share with admin"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Saved products, looks, wishlist ----------
function SavedItems() {
  const [items, setItems] = useState<Saved[] | null>(null);
  const load = useCallback(() => api<{ items: Saved[] }>("/api/saved").then((d) => setItems(d.items)).catch(() => setItems([])), []);
  useEffect(() => { load(); }, [load]);
  async function del(id: number) { await api(`/api/saved?id=${id}`, { method: "DELETE" }).catch(() => {}); load(); }
  if (!items) return <div className="skeleton h-48" />;
  const groups: [Saved["kind"], string, string, string][] = [
    ["routine", "Saved routines", "Save your AM & PM routine from Glow Routine.", "/glow-routine"],
    ["product", "Saved products", "Save products from the Beauty Shelf.", "/beauty-shelf"],
    ["look", "Saved looks", "Save palettes and try-on looks from the Color Studio.", "/color-studio"],
    ["wishlist", "Wishlist", "Tap “Wishlist” on any product in the Beauty Shelf.", "/beauty-shelf"],
  ];
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {groups.map(([kind, title, empty, href]) => {
        const list = items.filter((i) => i.kind === kind);
        return (
          <div key={kind} className="card card-pad">
            <h3 className="text-xl">{title} <span className="text-sm text-cocoa-soft">({list.length})</span></h3>
            {list.length === 0 ? <p className="mt-3 text-sm text-cocoa-soft">{empty} <Link href={href} className="font-medium text-rose">Go →</Link></p> : (
              <ul className="mt-4 space-y-2">
                {list.map((i) => (
                  <li key={i.id} className="flex items-start justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
                    <span className="flex min-w-0 items-start gap-3">
                      {kind === "look" && typeof i.data.lip === "string" && (
                        <span className="mt-0.5 flex -space-x-1.5">{[i.data.lip, i.data.blush].filter((c): c is string => typeof c === "string").map((c) => <span key={c} className="h-6 w-6 rounded-full border-2 border-white" style={{ background: c, color: textOn(c) }} />)}</span>
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{i.label}</span>
                        {i.data.price != null && <span className="text-xs text-cocoa-soft">{String(i.data.currency ?? "")} {String(i.data.price)}</span>}
                        {kind === "routine" && typeof i.data.amSteps === "string" && (
                          <span className="mt-1 block text-xs leading-relaxed text-cocoa-soft">
                            <strong className="text-cocoa">AM:</strong> {i.data.amSteps}
                            {typeof i.data.pmSteps === "string" && <><br /><strong className="text-cocoa">PM:</strong> {i.data.pmSteps}</>}
                          </span>
                        )}
                      </span>
                    </span>
                    <button onClick={() => del(i.id)} aria-label={`Remove ${i.label}`} className="shrink-0 text-cocoa-soft hover:text-rose"><TrashIcon width={17} height={17} /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
