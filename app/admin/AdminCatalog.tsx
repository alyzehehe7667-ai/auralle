"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Notice } from "@/components/ui";

type PkProduct = {
  id: number;
  name: string;
  brand: string;
  category: string | null;
  price_pkr: number | null;
  size: string | null;
  description?: string | null;
  usage_instructions?: string | null;
  ingredients_text?: string | null;
  concerns?: string | null;
  skin_types?: string | null;
  where_to_buy?: string | null;
  url?: string | null;
  image_url?: string | null;
  currency?: string | null;
  price?: number | null;
  countries?: string | null;
};

const EMPTY_FORM = {
  id: null as number | null,
  name: "",
  brand: "",
  category: "Skincare",
  price_pkr: "",
  size: "",
  description: "",
  usage_instructions: "",
  ingredients_text: "",
  concerns: "",
  skin_types: "",
  where_to_buy: "",
  url: "",
  image_url: "",
};

export function ProductsSection({ onChanged }: { onChanged?: () => void }) {
  const [scope, setScope] = useState<"pk" | "global">("pk");
  const [q, setQ] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<PkProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [brands, setBrands] = useState<{ brand: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ scope, page: String(page) });
    if (q.trim()) sp.set("q", q.trim());
    if (scope === "pk" && brandFilter) sp.set("brand", brandFilter);
    try {
      const d = await api<{ items: PkProduct[]; total: number; brands: { brand: string; count: number }[] }>(
        `/api/admin/products?${sp}`
      );
      setItems(d.items);
      setTotal(d.total);
      if (scope === "pk") setBrands(d.brands);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [scope, q, brandFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingImg(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch("/api/product-images", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Image upload failed.");
      setForm((prev) => ({ ...prev, image_url: data.url }));
      setMsg("Product image uploaded.");
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setUploadingImg(false);
    }
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const payload = {
        ...(form.id ? { id: form.id } : {}),
        name: form.name,
        brand: form.brand,
        category: form.category || "Skincare",
        price_pkr: form.price_pkr ? Number(form.price_pkr) : null,
        size: form.size || undefined,
        description: form.description || undefined,
        usage_instructions: form.usage_instructions || undefined,
        ingredients_text: form.ingredients_text || undefined,
        concerns: form.concerns || undefined,
        skin_types: form.skin_types || undefined,
        where_to_buy: form.where_to_buy || undefined,
        url: form.url || "",
        image_url: form.image_url || "",
      };
      if (form.id) {
        await api("/api/admin/products", { method: "PATCH", body: JSON.stringify(payload) });
        setMsg(`Updated "${form.name}".`);
      } else {
        await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
        setMsg(`Added "${form.name}".`);
      }
      setForm(EMPTY_FORM);
      setShowForm(false);
      load();
      onChanged?.();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function startEdit(p: PkProduct) {
    setForm({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category ?? "Skincare",
      price_pkr: p.price_pkr ? String(p.price_pkr) : "",
      size: p.size ?? "",
      description: p.description ?? "",
      usage_instructions: p.usage_instructions ?? "",
      ingredients_text: p.ingredients_text ?? "",
      concerns: p.concerns ?? "",
      skin_types: p.skin_types ?? "",
      where_to_buy: p.where_to_buy ?? "",
      url: p.url ?? "",
      image_url: p.image_url ?? "",
    });
    setShowForm(true);
  }

  async function removeProduct(id: number, name: string) {
    if (!confirm(`Delete "${name}" from Pakistani products?`)) return;
    setMsg(null);
    try {
      await api(`/api/admin/products?id=${id}`, { method: "DELETE" });
      setMsg(`Deleted "${name}".`);
      load();
      onChanged?.();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Product Management</p>
          <h2 className="text-2xl font-semibold sm:text-3xl">Skincare &amp; Pakistani beauty catalog</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={scope === "pk" ? "chip-on" : "chip-off"}
            onClick={() => {
              setScope("pk");
              setPage(0);
            }}
          >
            Pakistani products
          </button>
          <button
            type="button"
            className={scope === "global" ? "chip-on" : "chip-off"}
            onClick={() => {
              setScope("global");
              setPage(0);
            }}
          >
            International reference
          </button>
          {scope === "pk" && (
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => {
                setForm(EMPTY_FORM);
                setShowForm((s) => !s);
              }}
            >
              {showForm ? "Hide form" : "+ Add product"}
            </button>
          )}
        </div>
      </div>

      {msg && <Notice>{msg}</Notice>}

      {showForm && scope === "pk" && (
        <form onSubmit={saveProduct} className="card card-pad space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold">{form.id ? `Edit product #${form.id}` : "Add real skincare product (PKR)"}</h3>
            {form.id && (
              <button type="button" className="text-xs text-rose underline" onClick={() => setForm(EMPTY_FORM)}>
                Clear to create new
              </button>
            )}
          </div>
          <p className="text-xs text-cocoa-soft">Enter verified product information, official PKR pricing, and authentic ingredient lists only.</p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="p-name">Product name *</label>
              <input id="p-name" className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Niacinamide 10% Serum" />
            </div>
            <div>
              <label className="label" htmlFor="p-brand">Pakistani / brand name *</label>
              <input id="p-brand" className="input" required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Vince / Saeed Ghani / Organic Traveller" />
            </div>
            <div>
              <label className="label" htmlFor="p-cat">Category</label>
              <input id="p-cat" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Serum, Cleanser, Sunscreen…" />
            </div>
            <div>
              <label className="label" htmlFor="p-price">Price (PKR)</label>
              <input id="p-price" type="number" className="input" value={form.price_pkr} onChange={(e) => setForm({ ...form, price_pkr: e.target.value })} placeholder="1850" />
            </div>
            <div>
              <label className="label" htmlFor="p-size">Size</label>
              <input id="p-size" className="input" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="30 ml" />
            </div>
            <div>
              <label className="label" htmlFor="p-store">Where to buy</label>
              <input id="p-store" className="input" value={form.where_to_buy} onChange={(e) => setForm({ ...form, where_to_buy: e.target.value })} placeholder="Official Store / Naheed" />
            </div>
            <div>
              <label className="label" htmlFor="p-skin">Skin types</label>
              <input id="p-skin" className="input" value={form.skin_types} onChange={(e) => setForm({ ...form, skin_types: e.target.value })} placeholder="oily, combination, sensitive" />
            </div>
            <div>
              <label className="label" htmlFor="p-concerns">Concerns</label>
              <input id="p-concerns" className="input" value={form.concerns} onChange={(e) => setForm({ ...form, concerns: e.target.value })} placeholder="acne, pigmentation, redness" />
            </div>
            <div>
              <label className="label" htmlFor="p-url">Official product URL</label>
              <input id="p-url" className="input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://…" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="p-desc">Description</label>
              <textarea id="p-desc" rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Verified product overview…" />
            </div>
            <div>
              <label className="label" htmlFor="p-usage">Usage instructions</label>
              <textarea id="p-usage" rows={2} className="input" value={form.usage_instructions} onChange={(e) => setForm({ ...form, usage_instructions: e.target.value })} placeholder="Apply 2–3 drops on clean damp skin…" />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="p-ing">Ingredients list</label>
            <textarea id="p-ing" rows={2} className="input" value={form.ingredients_text} onChange={(e) => setForm({ ...form, ingredients_text: e.target.value })} placeholder="Aqua, Niacinamide, Zinc PCA…" />
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-cream p-4">
            {form.image_url && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={form.image_url} alt="Preview" className="h-14 w-14 rounded-2xl border border-rose-light object-cover" />
            )}
            <div className="flex-1 min-w-[200px]">
              <label className="label" htmlFor="p-img-url">Product image URL or upload</label>
              <input id="p-img-url" className="input" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://… or upload below" />
            </div>
            <label className={`btn-soft btn-sm cursor-pointer ${uploadingImg ? "pointer-events-none opacity-60" : ""}`}>
              {uploadingImg ? "Uploading…" : "Upload photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={uploadImage} />
            </label>
          </div>

          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Saving…" : form.id ? "Save product changes" : "Add product"}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-2">
          <input
            className="input"
            placeholder={scope === "pk" ? "Search Pakistani products, brands or ingredients…" : "Search global reference catalog…"}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            aria-label="Search products"
          />
          {scope === "pk" && (
            <select
              className="input"
              value={brandFilter}
              onChange={(e) => {
                setBrandFilter(e.target.value);
                setPage(0);
              }}
              aria-label="Filter Pakistani beauty brands"
            >
              <option value="">All Pakistani beauty brands ({brands.length})</option>
              {brands.map((b) => (
                <option key={b.brand} value={b.brand}>
                  {b.brand} ({b.count})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="card p-4 sm:p-6">
        <div className="mb-3 flex items-center justify-between text-xs text-cocoa-soft">
          <span>{total.toLocaleString()} products matched</span>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Previous
            </button>
            <span className="self-center">Page {page + 1}</span>
            <button type="button" className="btn-ghost btn-sm" disabled={(page + 1) * 24 >= total} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        </div>

        {loading ? (
          <div className="skeleton h-48" />
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-cocoa-soft">No products found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rose-light text-xs uppercase text-cocoa-soft">
                <tr>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Brand</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Price</th>
                  {scope === "pk" && <th className="py-2">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-light/40">
                {items.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-3">
                        {p.image_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={p.image_url} alt="" className="h-10 w-10 shrink-0 rounded-xl border border-rose-light/60 object-cover" />
                        ) : (
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blush font-display text-sm text-rose">
                            {p.name.charAt(0)}
                          </span>
                        )}
                        <div>
                          <p className="font-medium text-cocoa">{p.name}</p>
                          {p.size && <p className="text-[11px] text-cocoa-soft">{p.size}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-cocoa-soft">{p.brand}</td>
                    <td className="py-2.5 pr-4 text-xs text-cocoa-soft">{p.category ?? "Skincare"}</td>
                    <td className="py-2.5 pr-4 text-xs font-medium text-cocoa">
                      {scope === "pk" ? (p.price_pkr ? `PKR ${p.price_pkr.toLocaleString()}` : "—") : p.price ? `${p.currency ?? ""} ${p.price}` : "—"}
                    </td>
                    {scope === "pk" && (
                      <td className="py-2.5">
                        <div className="flex gap-2">
                          <button type="button" className="btn-soft btn-sm" onClick={() => startEdit(p)}>
                            Edit
                          </button>
                          <button type="button" className="text-xs text-rose underline" onClick={() => removeProduct(p.id, p.name)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

type IngredientRow = {
  id: number;
  inci_name: string;
  description: string | null;
  functions: string | null;
  compatibility: string | null;
  warnings: string | null;
  restriction: string | null;
  connected_pk_count: number;
};

const EMPTY_ING = {
  id: null as number | null,
  inci_name: "",
  functions: "",
  description: "",
  compatibility: "",
  warnings: "",
  restriction: "",
};

export function IngredientsSection({ onChanged }: { onChanged?: () => void }) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<IngredientRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_ING);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ page: String(page) });
    if (q.trim()) sp.set("q", q.trim());
    try {
      const d = await api<{ items: IngredientRow[]; total: number }>(`/api/admin/ingredients?${sp}`);
      setItems(d.items);
      setTotal(d.total);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [q, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveIngredient(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const payload = {
        ...(form.id ? { id: form.id } : {}),
        inci_name: form.inci_name,
        functions: form.functions || undefined,
        description: form.description || undefined,
        compatibility: form.compatibility || undefined,
        warnings: form.warnings || undefined,
        restriction: form.restriction || undefined,
      };
      if (form.id) {
        await api("/api/admin/ingredients", { method: "PATCH", body: JSON.stringify(payload) });
        setMsg(`Updated "${form.inci_name}".`);
      } else {
        await api("/api/admin/ingredients", { method: "POST", body: JSON.stringify(payload) });
        setMsg(`Added "${form.inci_name}".`);
      }
      setForm(EMPTY_ING);
      setShowForm(false);
      load();
      onChanged?.();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function startEdit(i: IngredientRow) {
    setForm({
      id: i.id,
      inci_name: i.inci_name,
      functions: i.functions ?? "",
      description: i.description ?? "",
      compatibility: i.compatibility ?? "",
      warnings: i.warnings ?? "",
      restriction: i.restriction ?? "",
    });
    setShowForm(true);
  }

  async function removeIng(id: number, name: string) {
    if (!confirm(`Delete ingredient "${name}"?`)) return;
    await api(`/api/admin/ingredients?id=${id}`, { method: "DELETE" });
    setMsg(`Deleted "${name}".`);
    load();
    onChanged?.();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Ingredient Database</p>
          <h2 className="text-2xl font-semibold sm:text-3xl">CosIng &amp; active reference</h2>
        </div>
        <button
          type="button"
          className="btn-primary btn-sm"
          onClick={() => {
            setForm(EMPTY_ING);
            setShowForm((s) => !s);
          }}
        >
          {showForm ? "Hide form" : "+ Add ingredient"}
        </button>
      </div>

      {msg && <Notice>{msg}</Notice>}

      {showForm && (
        <form onSubmit={saveIngredient} className="card card-pad space-y-4">
          <h3 className="text-xl font-semibold">{form.id ? `Edit ${form.inci_name}` : "Add verified ingredient"}</h3>
          <p className="text-xs text-cocoa-soft">Record only verified CosIng or dermatological facts. Never invent safety claims.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="ing-name">INCI Name *</label>
              <input id="ing-name" className="input" required value={form.inci_name} onChange={(e) => setForm({ ...form, inci_name: e.target.value })} placeholder="e.g. Niacinamide" />
            </div>
            <div>
              <label className="label" htmlFor="ing-fn">Functions</label>
              <input id="ing-fn" className="input" value={form.functions} onChange={(e) => setForm({ ...form, functions: e.target.value })} placeholder="SOOTHING, SKIN CONDITIONING" />
            </div>
            <div>
              <label className="label" htmlFor="ing-comp">Compatibility notes</label>
              <input id="ing-comp" className="input" value={form.compatibility} onChange={(e) => setForm({ ...form, compatibility: e.target.value })} placeholder="Pairs well with Hyaluronic Acid, Ceramides…" />
            </div>
            <div>
              <label className="label" htmlFor="ing-warn">Warnings / restrictions</label>
              <input id="ing-warn" className="input" value={form.warnings} onChange={(e) => setForm({ ...form, warnings: e.target.value })} placeholder="Avoid high-pH layering with strong acids…" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="ing-desc">Description</label>
            <textarea id="ing-desc" rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Saving…" : form.id ? "Save ingredient" : "Add ingredient"}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card p-4 sm:p-5">
        <input
          className="input"
          placeholder="Search ingredients by INCI name, function, or description…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          aria-label="Search ingredients"
        />
      </div>

      <div className="card p-4 sm:p-6">
        <div className="mb-3 flex items-center justify-between text-xs text-cocoa-soft">
          <span>{total.toLocaleString()} ingredients</span>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Previous
            </button>
            <span className="self-center">Page {page + 1}</span>
            <button type="button" className="btn-ghost btn-sm" disabled={(page + 1) * 24 >= total} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        </div>

        {loading ? (
          <div className="skeleton h-48" />
        ) : (
          <div className="space-y-3">
            {items.map((ing) => (
              <div key={ing.id} className="rounded-2xl border border-rose-light/50 bg-cream/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-display text-base font-semibold text-cocoa">{ing.inci_name}</h4>
                      {ing.connected_pk_count > 0 && (
                        <span className="rounded-full bg-blush px-2.5 py-0.5 text-[10px] font-semibold text-rose">
                          {ing.connected_pk_count} connected Pakistani product{ing.connected_pk_count > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    {ing.functions && <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-rose">{ing.functions}</p>}
                    {ing.description && <p className="mt-1.5 text-xs text-cocoa-soft">{ing.description}</p>}
                    {(ing.compatibility || ing.warnings) && (
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {ing.compatibility && <p className="rounded-xl bg-white px-3 py-1.5 text-[11px] text-cocoa"><strong>Compatibility:</strong> {ing.compatibility}</p>}
                        {ing.warnings && <p className="rounded-xl bg-[#FDF2F2] px-3 py-1.5 text-[11px] text-[#8A2E2E]"><strong>Warnings:</strong> {ing.warnings}</p>}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn-soft btn-sm" onClick={() => startEdit(ing)}>
                      Edit
                    </button>
                    <button type="button" className="text-xs text-rose underline" onClick={() => removeIng(ing.id, ing.inci_name)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
