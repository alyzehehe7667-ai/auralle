"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Notice } from "@/components/ui";
import { StatCard, type OverviewResponse } from "./AdminCharts";

type ConcernCareEntry = { title: string; intro: string; do: string[]; avoid: string[]; ingredients: string[] };
type ConflictEntry = { a: string; b: string; level: "avoid" | "caution"; why: string; fix: string };
type GlowContent = {
  morningSteps: string[];
  eveningSteps: string[];
  conflicts: ConflictEntry[];
  concernCare: Record<string, ConcernCareEntry>;
};

type SeasonSwatch = { name: string; hex: string };
type SeasonEntry = {
  tagline: string;
  description: string;
  metals: string;
  lipstick: SeasonSwatch[];
  blush: SeasonSwatch[];
  eyeshadow: SeasonSwatch[];
};
type ColorStudioContent = {
  seasons: Record<string, SeasonEntry>;
  undertoneNotes: Record<string, string>;
  faceShapes: Record<string, { summary: string; contour: string; blush: string; brows: string; lips: string }>;
  occasions: Record<string, { title: string; vibe: string; steps: string[] }>;
};

export function GlowRoutineManager({ overview }: { overview: OverviewResponse }) {
  const [content, setContent] = useState<GlowContent | null>(null);
  const [concernKey, setConcernKey] = useState("acne");
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ content: { glow_routine: GlowContent } }>("/api/admin/content")
      .then((d) => setContent(d.content.glow_routine))
      .catch((e) => setMsg((e as Error).message));
  }, []);

  async function save() {
    if (!content) return;
    setSaving(true);
    setMsg(null);
    try {
      await api("/api/admin/content", {
        method: "PUT",
        body: JSON.stringify({ section_key: "glow_routine", data: content }),
      });
      setMsg("Glow Routine educational content & compatibility rules saved live.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!content) return <div className="skeleton h-64" />;
  const care = content.concernCare[concernKey] ?? Object.values(content.concernCare)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Glow Routine Management</p>
          <h2 className="text-2xl font-semibold sm:text-3xl">Routines, steps &amp; educational care</h2>
        </div>
        <button type="button" className="btn-primary btn-sm" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save routine changes"}
        </button>
      </div>

      {msg && <Notice>{msg}</Notice>}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Saved user routines" value={overview.counts.saved_routines} hint="Aggregate count only" accent />
        <StatCard label="Morning check-ins" value={overview.engagement.routineChecks.am_count} hint="Completed AM steps" />
        <StatCard label="Evening check-ins" value={overview.engagement.routineChecks.pm_count} hint="Completed PM steps" />
      </div>

      <p className="rounded-3xl border border-rose-light bg-white px-5 py-3 text-xs text-cocoa-soft">
        Admin edits update Auralle&apos;s educational templates and ingredient guidance without modifying users&apos; private saved routines.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card card-pad space-y-3">
          <h3 className="text-xl font-semibold">Morning routine steps (one per line)</h3>
          <textarea
            rows={5}
            className="input"
            value={content.morningSteps.join("\n")}
            onChange={(e) => setContent({ ...content, morningSteps: e.target.value.split("\n").filter(Boolean) })}
          />
        </div>
        <div className="card card-pad space-y-3">
          <h3 className="text-xl font-semibold">Evening routine steps (one per line)</h3>
          <textarea
            rows={5}
            className="input"
            value={content.eveningSteps.join("\n")}
            onChange={(e) => setContent({ ...content, eveningSteps: e.target.value.split("\n").filter(Boolean) })}
          />
        </div>
      </div>

      {care && (
        <div className="card card-pad space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-semibold">Educational skincare content by concern</h3>
            <select className="input w-48" value={concernKey} onChange={(e) => setConcernKey(e.target.value)} aria-label="Concern">
              {Object.entries(content.concernCare).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Intro guidance</label>
              <textarea
                rows={3}
                className="input"
                value={care.intro}
                onChange={(e) =>
                  setContent({
                    ...content,
                    concernCare: { ...content.concernCare, [concernKey]: { ...care, intro: e.target.value } },
                  })
                }
              />
            </div>
            <div>
              <label className="label">Ingredients to look for (comma-separated)</label>
              <textarea
                rows={3}
                className="input"
                value={care.ingredients.join(", ")}
                onChange={(e) =>
                  setContent({
                    ...content,
                    concernCare: {
                      ...content.concernCare,
                      [concernKey]: { ...care, ingredients: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) },
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="label">Do guidelines (one per line)</label>
              <textarea
                rows={4}
                className="input"
                value={care.do.join("\n")}
                onChange={(e) =>
                  setContent({
                    ...content,
                    concernCare: { ...content.concernCare, [concernKey]: { ...care, do: e.target.value.split("\n").filter(Boolean) } },
                  })
                }
              />
            </div>
            <div>
              <label className="label">Avoid guidelines (one per line)</label>
              <textarea
                rows={4}
                className="input"
                value={care.avoid.join("\n")}
                onChange={(e) =>
                  setContent({
                    ...content,
                    concernCare: { ...content.concernCare, [concernKey]: { ...care, avoid: e.target.value.split("\n").filter(Boolean) } },
                  })
                }
              />
            </div>
          </div>
        </div>
      )}

      <div className="card card-pad space-y-3">
        <h3 className="text-xl font-semibold">Ingredient compatibility warnings ({content.conflicts.length})</h3>
        <div className="space-y-3">
          {content.conflicts.map((c, idx) => (
            <div key={`${c.a}-${c.b}-${idx}`} className="grid gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase text-rose">
                  {c.a} + {c.b} ({c.level})
                </p>
              </div>
              <input
                className="input"
                value={c.why}
                onChange={(e) => {
                  const next = [...content.conflicts];
                  next[idx] = { ...c, why: e.target.value };
                  setContent({ ...content, conflicts: next });
                }}
                aria-label="Why conflict occurs"
              />
              <input
                className="input"
                value={c.fix}
                onChange={(e) => {
                  const next = [...content.conflicts];
                  next[idx] = { ...c, fix: e.target.value };
                  setContent({ ...content, conflicts: next });
                }}
                aria-label="How to fix conflict"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type ShadeRow = {
  id: number;
  brand: string;
  product: string;
  shade_name: string;
  hex: string;
  undertone: "warm" | "cool" | "neutral" | "olive";
  lightness: number | null;
};

export function ColorStudioManager() {
  const [cs, setCs] = useState<ColorStudioContent | null>(null);
  const [seasonKey, setSeasonKey] = useState("Soft Autumn");
  const [occasionKey, setOccasionKey] = useState("everyday");
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Foundation shade reference manager
  const [shades, setShades] = useState<ShadeRow[]>([]);
  const [shadeQ, setShadeQ] = useState("");
  const [shadeForm, setShadeForm] = useState({
    brand: "",
    product: "",
    shade_name: "",
    hex: "#D8A689",
    undertone: "warm" as "warm" | "cool" | "neutral" | "olive",
  });

  const loadShades = useCallback(async () => {
    const sp = new URLSearchParams();
    if (shadeQ.trim()) sp.set("q", shadeQ.trim());
    const d = await api<{ items: ShadeRow[] }>(`/api/admin/shades?${sp}`).catch(() => ({ items: [] }));
    setShades(d.items);
  }, [shadeQ]);

  useEffect(() => {
    api<{ content: { color_studio: ColorStudioContent } }>("/api/admin/content")
      .then((d) => setCs(d.content.color_studio))
      .catch((e) => setMsg((e as Error).message));
    loadShades();
  }, [loadShades]);

  async function saveStudio() {
    if (!cs) return;
    setSaving(true);
    setMsg(null);
    try {
      await api("/api/admin/content", {
        method: "PUT",
        body: JSON.stringify({ section_key: "color_studio", data: cs }),
      });
      setMsg("Color Studio guides & shade notes saved live.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function addShade(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api("/api/admin/shades", { method: "POST", body: JSON.stringify(shadeForm) });
      setMsg(`Added foundation shade "${shadeForm.shade_name}".`);
      setShadeForm({ brand: "", product: "", shade_name: "", hex: "#D8A689", undertone: "warm" });
      loadShades();
    } catch (err) {
      setMsg((err as Error).message);
    }
  }

  async function deleteShade(id: number, name: string) {
    if (!confirm(`Delete shade "${name}"?`)) return;
    await api(`/api/admin/shades?id=${id}`, { method: "DELETE" });
    loadShades();
  }

  if (!cs) return <div className="skeleton h-64" />;
  const season = cs.seasons[seasonKey] ?? Object.values(cs.seasons)[0];
  const occasion = cs.occasions[occasionKey] ?? Object.values(cs.occasions)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Color Studio Management</p>
          <h2 className="text-2xl font-semibold sm:text-3xl">Seasons, undertones, shades &amp; makeup guides</h2>
        </div>
        <button type="button" className="btn-primary btn-sm" onClick={saveStudio} disabled={saving}>
          {saving ? "Saving…" : "Save Color Studio edits"}
        </button>
      </div>

      {msg && <Notice>{msg}</Notice>}

      <div className="grid gap-6 lg:grid-cols-2">
        {season && (
          <div className="card card-pad space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-semibold">Seasonal color analysis</h3>
              <select className="input w-48" value={seasonKey} onChange={(e) => setSeasonKey(e.target.value)} aria-label="Season">
                {Object.keys(cs.seasons).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Season tagline</label>
              <input
                className="input"
                value={season.tagline}
                onChange={(e) => setCs({ ...cs, seasons: { ...cs.seasons, [seasonKey]: { ...season, tagline: e.target.value } } })}
              />
            </div>
            <div>
              <label className="label">Season description</label>
              <textarea
                rows={3}
                className="input"
                value={season.description}
                onChange={(e) => setCs({ ...cs, seasons: { ...cs.seasons, [seasonKey]: { ...season, description: e.target.value } } })}
              />
            </div>
            <div>
              <p className="label">Signature lipstick &amp; blush shades</p>
              <div className="flex flex-wrap gap-2">
                {[...season.lipstick, ...season.blush].map((sw) => (
                  <span key={`${sw.name}-${sw.hex}`} className="inline-flex items-center gap-1.5 rounded-full border border-rose-light bg-cream px-2.5 py-1 text-xs">
                    <span className="h-3 w-3 rounded-full" style={{ background: sw.hex }} />
                    {sw.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="card card-pad space-y-4">
          <h3 className="text-xl font-semibold">Undertone education</h3>
          {Object.entries(cs.undertoneNotes).map(([tone, note]) => (
            <div key={tone}>
              <label className="label capitalize">{tone} undertone</label>
              <input
                className="input"
                value={note}
                onChange={(e) => setCs({ ...cs, undertoneNotes: { ...cs.undertoneNotes, [tone]: e.target.value } })}
              />
            </div>
          ))}
        </div>
      </div>

      {occasion && (
        <div className="card card-pad space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xl font-semibold">Occasion-based makeup guide</h3>
            <select className="input w-48" value={occasionKey} onChange={(e) => setOccasionKey(e.target.value)} aria-label="Occasion">
              {Object.entries(cs.occasions).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Vibe &amp; finish</label>
              <input
                className="input"
                value={occasion.vibe}
                onChange={(e) =>
                  setCs({ ...cs, occasions: { ...cs.occasions, [occasionKey]: { ...occasion, vibe: e.target.value } } })
                }
              />
            </div>
            <div>
              <label className="label">Application steps (one per line)</label>
              <textarea
                rows={4}
                className="input"
                value={occasion.steps.join("\n")}
                onChange={(e) =>
                  setCs({
                    ...cs,
                    occasions: {
                      ...cs.occasions,
                      [occasionKey]: { ...occasion, steps: e.target.value.split("\n").filter(Boolean) },
                    },
                  })
                }
              />
            </div>
          </div>
        </div>
      )}

      <div className="card card-pad space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-semibold">Foundation shade reference database</h3>
          <input
            className="input w-64"
            placeholder="Search shades by brand or name…"
            value={shadeQ}
            onChange={(e) => setShadeQ(e.target.value)}
            aria-label="Search foundation shades"
          />
        </div>

        <form onSubmit={addShade} className="grid gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-6">
          <input className="input" required placeholder="Brand" value={shadeForm.brand} onChange={(e) => setShadeForm({ ...shadeForm, brand: e.target.value })} />
          <input className="input" required placeholder="Foundation line" value={shadeForm.product} onChange={(e) => setShadeForm({ ...shadeForm, product: e.target.value })} />
          <input className="input" required placeholder="Shade name" value={shadeForm.shade_name} onChange={(e) => setShadeForm({ ...shadeForm, shade_name: e.target.value })} />
          <input className="input" required placeholder="#D8A689" value={shadeForm.hex} onChange={(e) => setShadeForm({ ...shadeForm, hex: e.target.value })} />
          <select className="input" value={shadeForm.undertone} onChange={(e) => setShadeForm({ ...shadeForm, undertone: e.target.value as ShadeRow["undertone"] })}>
            <option value="warm">Warm</option>
            <option value="neutral">Neutral</option>
            <option value="cool">Cool</option>
            <option value="olive">Olive</option>
          </select>
          <button type="submit" className="btn-primary btn-sm">Add shade</button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shades.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 rounded-2xl border border-rose-light/60 bg-white p-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-9 w-9 shrink-0 rounded-full border border-beige shadow-sm" style={{ background: s.hex }} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-cocoa">{s.shade_name}</p>
                  <p className="truncate text-[11px] text-cocoa-soft">{s.brand} · {s.undertone}</p>
                </div>
              </div>
              <button type="button" className="text-xs text-rose underline shrink-0" onClick={() => deleteShade(s.id, s.shade_name)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
