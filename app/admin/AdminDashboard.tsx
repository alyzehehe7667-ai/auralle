"use client";
import { useCallback, useEffect, useState } from "react";
import { useUser } from "@/components/UserProvider";
import { EmptyState, LoginPrompt, Notice } from "@/components/ui";
import { ShieldIcon, TrashIcon } from "@/components/icons";
import { api } from "@/lib/client";

type AdminData = {
  counts: {
    users: number; scans: number; photos: number; journals: number; saved: number;
    products: number; pakistani_products: number; ingredients: number; skin_tones: number;
  };
  users: { id: string; name: string; email: string; role: "user" | "admin"; created_at: string }[];
  pkProducts: { id: number; name: string; brand: string; category: string | null; price_pkr: number | null; size: string | null }[];
};

export function AdminDashboard() {
  const { user, loading, db } = useUser();
  if (loading) return <div className="skeleton h-72" />;
  if (!db) return <EmptyState title="Database not connected" body="Add DATABASE_URL and run migrations to use the Admin Dashboard." />;
  if (!user) return <LoginPrompt what="access the Admin Dashboard" />;
  if (user.role !== "admin") {
    return (
      <div className="card card-pad mx-auto max-w-2xl space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush text-rose"><ShieldIcon /></span>
          <div>
            <p className="eyebrow">Access restricted</p>
            <h2 className="text-2xl font-semibold">Admin role required</h2>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-cocoa-soft">
          You are logged in as <strong className="text-cocoa">{user.email}</strong> (role: <code className="rounded bg-cream px-1.5 py-0.5 text-xs">user</code>).
          To make this account an Admin, run this command in your project terminal:
        </p>
        <pre className="overflow-x-auto rounded-2xl bg-cream p-4 text-xs text-cocoa">{`npm run db:admin -- ${user.email}`}</pre>
        <p className="text-xs text-cocoa-soft">Or add <code className="rounded bg-cream px-1 py-0.5">ADMIN_EMAIL={user.email}</code> to <code className="rounded bg-cream px-1 py-0.5">.env</code> and log in again.</p>
      </div>
    );
  }
  return <Panel currentId={user.id} currentName={user.name} currentEmail={user.email} />;
}

function Panel({ currentId, currentName, currentEmail }: { currentId: string; currentName: string; currentEmail: string }) {
  const [data, setData] = useState<AdminData | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "", brand: "", category: "Serum", price_pkr: "", size: "", ingredients_text: "", concerns: "", where_to_buy: "", url: "", image_url: "",
  });

  const load = useCallback(() => {
    api<AdminData>("/api/admin").then(setData).catch((e) => setErr((e as Error).message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null); setErr(null);
    try {
      await api("/api/admin", {
        method: "POST",
        body: JSON.stringify({
          action: "add_pk_product",
          name: form.name,
          brand: form.brand,
          category: form.category,
          price_pkr: form.price_pkr ? Number(form.price_pkr) : null,
          size: form.size,
          ingredients_text: form.ingredients_text,
          concerns: form.concerns,
          where_to_buy: form.where_to_buy,
          url: form.url,
          image_url: form.image_url,
        }),
      });
      setForm({ name: "", brand: "", category: "Serum", price_pkr: "", size: "", ingredients_text: "", concerns: "", where_to_buy: "", url: "", image_url: "" });
      setMsg("Pakistani product added to database.");
      load();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  async function removePk(id: number) {
    if (!confirm("Remove this product from the Pakistani products table?")) return;
    await api(`/api/admin?id=${id}`, { method: "DELETE" }).catch(() => {});
    load();
  }

  async function toggleRole(userId: string, nextRole: "user" | "admin") {
    setErr(null);
    try {
      await api("/api/admin", { method: "POST", body: JSON.stringify({ action: "set_role", user_id: userId, role: nextRole }) });
      load();
    } catch (e) { setErr((e as Error).message); }
  }

  if (!data) return <div className="skeleton h-80" />;

  return (
    <div className="space-y-8">
      {/* Admin Profile Card */}
      <div className="card card-pad flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-blush/60 via-white to-cream">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-rose font-display text-3xl text-white shadow-glow">
            {currentName.charAt(0).toUpperCase()}
          </span>
          <div>
            <span className="rounded-full bg-rose px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">Admin Profile</span>
            <h2 className="mt-1 text-2xl font-semibold">{currentName}</h2>
            <p className="text-xs text-cocoa-soft">{currentEmail}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {[
            ["Users", data.counts.users],
            ["Scans", data.counts.scans],
            ["Journal", data.counts.journals],
            ["Saved", data.counts.saved],
            ["Photos", data.counts.photos],
          ].map(([l, v]) => (
            <div key={String(l)} className="rounded-2xl bg-white px-4 py-2.5 text-center shadow-soft">
              <p className="font-display text-2xl text-rose">{v}</p>
              <p className="text-[10px] uppercase tracking-wider text-cocoa-soft">{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Dataset Health */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["International Products", data.counts.products, "Open Beauty Facts"],
          ["Pakistani Products", data.counts.pakistani_products, "Local PKR catalog"],
          ["CosIng Ingredients", data.counts.ingredients, "EU INCI inventory"],
          ["Foundation Shades", data.counts.skin_tones, "International shades"],
        ].map(([title, count, sub]) => (
          <div key={String(title)} className="card p-5">
            <p className="label">{sub}</p>
            <p className="font-display text-3xl text-cocoa">{Number(count).toLocaleString()}</p>
            <p className="mt-1 text-sm font-medium text-rose">{title}</p>
          </div>
        ))}
      </div>

      {err && <Notice tone="error">{err}</Notice>}
      {msg && <Notice tone="info">{msg}</Notice>}

      {/* Add Pakistani product + list */}
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={addProduct} className="card card-pad space-y-3">
          <p className="eyebrow">Catalog manager</p>
          <h3 className="text-2xl font-semibold">Add Pakistani product</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="ap-name">Product name *</label><input id="ap-name" className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="ap-brand">Brand *</label><input id="ap-brand" className="input" required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
            <div><label className="label" htmlFor="ap-cat">Category</label><input id="ap-cat" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div><label className="label" htmlFor="ap-price">Price (PKR)</label><input id="ap-price" type="number" className="input" value={form.price_pkr} onChange={(e) => setForm({ ...form, price_pkr: e.target.value })} /></div>
            <div><label className="label" htmlFor="ap-size">Size</label><input id="ap-size" className="input" placeholder="e.g. 30 ml" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} /></div>
            <div><label className="label" htmlFor="ap-concerns">Concerns</label><input id="ap-concerns" className="input" placeholder="acne, oily, dry" value={form.concerns} onChange={(e) => setForm({ ...form, concerns: e.target.value })} /></div>
          </div>
          <div><label className="label" htmlFor="ap-ing">Ingredients list</label><textarea id="ap-ing" className="input min-h-20" value={form.ingredients_text} onChange={(e) => setForm({ ...form, ingredients_text: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="ap-url">Product URL</label><input id="ap-url" type="url" className="input" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
            <div><label className="label" htmlFor="ap-img">Image URL</label><input id="ap-img" type="url" className="input" placeholder="https://..." value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
          </div>
          <button className="btn-primary w-full" disabled={busy}>{busy ? "Adding…" : "Add to catalog"}</button>
        </form>

        <div className="card card-pad">
          <h3 className="text-2xl font-semibold">Recent Pakistani products</h3>
          <ul className="mt-4 max-h-[440px] space-y-2 overflow-y-auto pr-1">
            {data.pkProducts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="text-xs text-cocoa-soft">{p.brand} · {p.category ?? "Skincare"} · {p.price_pkr != null ? `PKR ${p.price_pkr}` : "No price"}</p>
                </div>
                <button type="button" onClick={() => removePk(p.id)} aria-label={`Delete ${p.name}`} className="shrink-0 text-cocoa-soft hover:text-rose"><TrashIcon width={17} height={17} /></button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Users & Roles */}
      <div className="card card-pad">
        <h3 className="text-2xl font-semibold">Users &amp; roles</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b border-rose-light/50 text-xs uppercase tracking-wider text-cocoa-soft">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Role</th>
                <th className="py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-light/30">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium">{u.name}</td>
                  <td className="py-3 pr-4 text-cocoa-soft">{u.email}</td>
                  <td className="py-3 pr-4"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${u.role === "admin" ? "bg-rose text-white" : "bg-blush text-rose"}`}>{u.role}</span></td>
                  <td className="py-3">
                    {u.id === currentId ? <span className="text-xs text-cocoa-soft">Current session</span> : (
                      <button type="button" className="btn-ghost btn-sm" onClick={() => toggleRole(u.id, u.role === "admin" ? "user" : "admin")}>
                        {u.role === "admin" ? "Set as user" : "Promote to admin"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
