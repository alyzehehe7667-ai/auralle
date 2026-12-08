"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useUser } from "@/components/UserProvider";
import { EmptyState, LoginPrompt, Notice } from "@/components/ui";
import { LockIcon, ShieldIcon, TrashIcon } from "@/components/icons";
import { api, localRemove } from "@/lib/client";
import { BUDGETS, type Budget } from "@/lib/beauty-data";

type Profile = {
  skin_type: string | null; skin_concerns: string[]; sensitivity: string | null; hair_type: string | null; hair_concerns: string[];
  makeup_style: string | null; makeup_preferences: string[]; budget: Budget | null; photo_consent: boolean; consent_at: string | null;
};

const OPTIONS = {
  skin_type: ["oily", "dry", "combination", "normal", "sensitive"],
  skin_concerns: ["acne", "dry", "oily", "sensitive", "pigmentation", "redness", "texture"],
  sensitivity: ["low", "medium", "high"],
  hair_type: ["straight", "wavy", "curly", "coily"],
  hair_concerns: ["frizz", "dryness", "oily scalp", "dandruff", "hair fall", "colour-treated"],
  makeup_style: ["natural", "soft-glam", "bold", "minimal"],
  makeup_preferences: ["fragrance-free", "vegan", "cruelty-free", "long-wear", "matte finish", "dewy finish", "halal"],
} as const;

export function ProfilePage() {
  const { user, loading, db } = useUser();
  if (loading) return <div className="skeleton h-72" />;
  if (!db) return <EmptyState title="Database not connected" body="Your Beauty Profile needs the database. Add DATABASE_URL and run the migrations." />;
  if (!user) return <LoginPrompt what="build your Beauty Profile" />;
  return <Editor />;
}

function Editor() {
  const router = useRouter();
  const { user, setUser } = useUser();
  const [p, setP] = useState<Profile | null>(null);
  const [name, setName] = useState(user?.name ?? "");
  const [photos, setPhotos] = useState(0);
  const [msg, setMsg] = useState<{ tone: "info" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ profile: Profile; photos: number }>("/api/profile").then((d) => { setP(d.profile); setPhotos(d.photos); }).catch((e) => setMsg({ tone: "error", text: e.message }));
  }, []);
  if (!p) return <div className="skeleton h-72" />;

  const single = (k: "skin_type" | "sensitivity" | "hair_type" | "makeup_style", v: string) => setP({ ...p, [k]: p[k] === v ? null : v });
  const multi = (k: "skin_concerns" | "hair_concerns" | "makeup_preferences", v: string) => setP({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] });

  async function save() {
    if (!p) return;
    setSaving(true); setMsg(null);
    try {
      await api("/api/profile", { method: "PUT", body: JSON.stringify({
        name: name.trim() || undefined, skin_type: p.skin_type, skin_concerns: p.skin_concerns, sensitivity: p.sensitivity, hair_type: p.hair_type,
        hair_concerns: p.hair_concerns, makeup_style: p.makeup_style, makeup_preferences: p.makeup_preferences, budget: p.budget,
      }) });
      if (user && name.trim()) setUser({ ...user, name: name.trim() });
      setMsg({ tone: "info", text: "Profile saved." });
    } catch (e) { setMsg({ tone: "error", text: (e as Error).message }); } finally { setSaving(false); }
  }

  async function setConsent(v: boolean) {
    if (!p) return;
    if (!v && photos > 0 && !confirm(`Turning this off will permanently delete your ${photos} saved photo${photos > 1 ? "s" : ""}. Continue?`)) return;
    try {
      const d = await api<{ profile: Profile }>("/api/profile", { method: "PUT", body: JSON.stringify({ photo_consent: v }) });
      setP({ ...p, photo_consent: d.profile.photo_consent, consent_at: d.profile.consent_at });
      if (!v) setPhotos(0);
    } catch (e) { setMsg({ tone: "error", text: (e as Error).message }); }
  }

  async function deletePhotos() {
    if (!confirm("Delete all your saved photos permanently?")) return;
    const d = await api<{ deleted: number }>("/api/photos", { method: "DELETE" }).catch(() => ({ deleted: 0 }));
    setPhotos(0);
    setMsg({ tone: "info", text: `Deleted ${d.deleted} photo${d.deleted === 1 ? "" : "s"}.` });
  }

  async function deleteAccount() {
    const typed = prompt("This permanently deletes your account, scans, photos, journal and saved items. Type DELETE to confirm.");
    if (typed !== "DELETE") return;
    try {
      await api("/api/account", { method: "DELETE" });
      ["latestScan", "undertoneQuiz", "conflictItems"].forEach(localRemove);
      setUser(null);
      router.push("/");
    } catch (e) { setMsg({ tone: "error", text: (e as Error).message }); }
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    router.push("/");
  }

  const Group = ({ label, k, kind }: { label: string; k: keyof typeof OPTIONS; kind: "single" | "multi" }) => (
    <div>
      <p className="label">{label}</p>
      <div className="flex flex-wrap gap-2">
        {OPTIONS[k].map((v) => {
          const on = kind === "single" ? p[k as "skin_type"] === v : (p[k as "skin_concerns"] as string[]).includes(v);
          return <button key={v} type="button" aria-pressed={on} className={on ? "chip-on capitalize" : "chip-off capitalize"} onClick={() => (kind === "single" ? single(k as "skin_type", v) : multi(k as "skin_concerns", v))}>{v.replace("-", " ")}</button>;
        })}
      </div>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
      <div className="space-y-6">
        <section className="card card-pad space-y-5">
          <div className="flex items-center gap-4">
            <span className="relative flex h-16 w-16 shrink-0 items-center justify-center">
              <span className="animate-glow-ring absolute -inset-1 rounded-full bg-rose/30 blur-sm" aria-hidden />
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-rose font-display text-3xl text-white shadow-soft">{(name || user?.name || "A").charAt(0).toUpperCase()}</span>
            </span>
            <div className="min-w-0 flex-1">
              <label className="label" htmlFor="pname">Name</label>
              <input id="pname" className="input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
              <p className="mt-1 truncate text-xs text-cocoa-soft">{user?.email}</p>
            </div>
          </div>
        </section>
        <section className="card card-pad space-y-6">
          <h2 className="text-2xl font-semibold">Skin</h2>
          <Group label="Skin type" k="skin_type" kind="single" />
          <Group label="Skin concerns" k="skin_concerns" kind="multi" />
          <Group label="Sensitivity" k="sensitivity" kind="single" />
        </section>
        <section className="card card-pad space-y-6">
          <h2 className="text-2xl font-semibold">Hair</h2>
          <Group label="Hair type" k="hair_type" kind="single" />
          <Group label="Hair concerns" k="hair_concerns" kind="multi" />
        </section>
        <section className="card card-pad space-y-6">
          <h2 className="text-2xl font-semibold">Makeup & budget</h2>
          <Group label="Makeup style" k="makeup_style" kind="single" />
          <Group label="Preferences" k="makeup_preferences" kind="multi" />
          <div>
            <p className="label">Budget per product</p>
            <div className="flex flex-wrap gap-2">{(Object.keys(BUDGETS) as Budget[]).map((b) => <button key={b} type="button" className={p.budget === b ? "chip-on" : "chip-off"} onClick={() => setP({ ...p, budget: p.budget === b ? null : b })}>{BUDGETS[b].label}</button>)}</div>
          </div>
        </section>
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
        <div className="sticky bottom-20 z-20 flex justify-end lg:bottom-6"><button className="btn-primary shadow-glow" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save profile"}</button></div>
      </div>

      <aside className="space-y-6">
        <section id="privacy" className="card card-pad scroll-mt-24 space-y-5">
          <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blush text-rose"><ShieldIcon /></span><h2 className="text-2xl font-semibold">Privacy</h2></div>
          <div className="rounded-2xl bg-cream p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium">Allow saving photos</p>
                <p className="mt-1 text-xs leading-relaxed text-cocoa-soft">Lets you save before/after and scan photos to your private account. Photos are never used for AI training. Turning this off deletes all saved photos.</p>
              </div>
              <button role="switch" aria-checked={p.photo_consent} onClick={() => setConsent(!p.photo_consent)} className={`relative h-7 w-12 shrink-0 rounded-full transition ${p.photo_consent ? "bg-rose" : "bg-beige"}`}>
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${p.photo_consent ? "left-6" : "left-1"}`} />
              </button>
            </div>
            {p.consent_at && <p className="mt-2 text-[11px] text-cocoa-soft">Consent given {new Date(p.consent_at).toLocaleDateString()}</p>}
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span><LockIcon width={16} height={16} className="mr-1 inline text-rose" /> {photos} saved photo{photos === 1 ? "" : "s"}</span>
            <button className="btn-ghost btn-sm" onClick={deletePhotos} disabled={photos === 0}><TrashIcon width={15} height={15} /> Delete photos</button>
          </div>
        </section>
        <section className="card card-pad space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xl">Account</h3>
            {user?.role === "admin" && <span className="rounded-full bg-blush px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-rose">Admin</span>}
          </div>
          {user?.role === "admin" && <Link href="/admin" className="btn-soft w-full">Open Admin Dashboard →</Link>}
          <button className="btn-ghost w-full" onClick={logout}>Log out</button>
          <button className="btn w-full border border-[#F3C9C9] bg-[#FDECEC] text-[#8A2E2E] hover:bg-[#F9DCDC]" onClick={deleteAccount}>Delete my account</button>
          <p className="text-xs text-cocoa-soft">Deleting your account permanently removes all your data.</p>
        </section>
      </aside>
    </div>
  );
}
