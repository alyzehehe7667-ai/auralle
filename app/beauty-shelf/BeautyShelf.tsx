"use client";
import { useCallback, useEffect, useState } from "react";
import { EmptyState, Notice, Tabs } from "@/components/ui";
import { BookmarkIcon, HeartIcon } from "@/components/icons";
import { BrandShadesModal } from "@/components/BrandShadesModal";
import { useUser } from "@/components/UserProvider";
import { BUDGETS, CONCERN_KEYWORDS, irritantReason, type Budget } from "@/lib/beauty-data";
import { KBEAUTY_BRAND_PILLS, LUXURY_BRAND_PILLS, SEPHORA_SKINCARE_BRAND_PILLS } from "@/lib/product-filters";
import { api } from "@/lib/client";

type TabKey = "ingredients" | "finder" | "compare" | "pakistan";
type Status = { db: boolean; ingredients: boolean; products: boolean; pakistani_products: boolean };
type Product = {
  id: number; source: "products" | "pakistani_products"; name: string; brand: string | null; category: string | null; ingredients_text: string | null;
  price: number | null; currency: string | null; image_url: string | null; url: string | null; extra: string | null; matched?: string[];
  is_luxury?: boolean; collection?: "luxury" | "sephskin" | "kbeauty" | null;
};
type Ref = { source: Product["source"]; id: number };

export function BeautyShelf() {
  const [tab, setTab] = useState<TabKey>("finder");
  const [status, setStatus] = useState<Status | null>(null);
  const [compare, setCompare] = useState<Ref[]>([]);
  useEffect(() => {
    api<Status>("/api/status").then(setStatus).catch(() => setStatus({ db: false, ingredients: false, products: false, pakistani_products: false }));
  }, []);

  const toggleCompare = (p: Ref) => {
    setCompare((c) => (c.some((x) => x.id === p.id && x.source === p.source) ? c.filter((x) => !(x.id === p.id && x.source === p.source)) : c.length >= 3 ? c : [...c, p]));
  };

  return (
    <div className="space-y-8">
      <Tabs<TabKey> value={tab} onChange={setTab} items={[
        { v: "ingredients", label: "Ingredient checker" },
        { v: "finder", label: "Product finder" },
        { v: "compare", label: `Compare${compare.length ? ` (${compare.length})` : ""}` },
        { v: "pakistan", label: "Pakistani products" },
      ]} />
      {!status ? <div className="skeleton h-64" /> : (
        <>
          {tab === "ingredients" && <IngredientChecker status={status} />}
          {tab === "finder" && <Finder status={status} compare={compare} onCompare={toggleCompare} goCompare={() => setTab("compare")} />}
          {tab === "compare" && <Compare refs={compare} onRemove={toggleCompare} goFind={() => setTab("finder")} />}
          {tab === "pakistan" && <Pakistani status={status} compare={compare} onCompare={toggleCompare} />}
        </>
      )}
    </div>
  );
}

// ---------------- Ingredient checker ----------------
type IngResult = { name: string; found: boolean; inci_name: string | null; functions: string | null; description: string | null; restriction: string | null; irritant: string | null };

function IngredientChecker({ status }: { status: Status }) {
  const [text, setText] = useState("");
  const [res, setRes] = useState<{ hasData: boolean; results: IngResult[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      setRes(await api("/api/ingredients/check", { method: "POST", body: JSON.stringify({ text }) }));
    } catch (e) {
      setErr((e as Error & { code?: string }).code === "NO_DB" ? "The ingredient database isn't connected yet." : (e as Error).message);
    } finally { setBusy(false); }
  }

  const flagged = res?.results.filter((r) => r.irritant) ?? [];
  return (
    <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <form onSubmit={check} className="card card-pad h-fit">
        <h2 className="text-2xl font-semibold">What&apos;s inside?</h2>
        <p className="mt-1 text-sm text-cocoa-soft">Paste an ingredient list (INCI) from a product label. We look up each ingredient&apos;s purpose in the EU CosIng database and flag common irritants.</p>
        <textarea className="input mt-5 min-h-48" value={text} onChange={(e) => setText(e.target.value)} maxLength={6000} placeholder="Aqua, Glycerin, Niacinamide, Parfum, Linalool…" aria-label="Ingredient list" />
        <button className="btn-primary mt-4 w-full" disabled={busy || text.trim().length < 2}>{busy ? "Checking…" : "Check ingredients"}</button>
        {!status.ingredients && <p className="mt-3 text-xs text-cocoa-soft">The CosIng database isn&apos;t loaded yet, so purposes can&apos;t be shown. Irritant flags still work.</p>}
        {err && <div className="mt-3"><Notice tone="error">{err}</Notice></div>}
      </form>
      <div>
        {!res ? (
          <EmptyState kind="ingredients" title="Your ingredient breakdown appears here" body="Each ingredient will show its official function and whether it's a commonly reported irritant or allergen." />
        ) : (
          <div className="space-y-4 animate-fade-up">
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Ingredients" value={res.results.length} />
              <Stat label="Found in CosIng" value={res.hasData ? res.results.filter((r) => r.found).length : "—"} />
              <Stat label="Flagged" value={flagged.length} highlight={flagged.length > 0} />
            </div>
            {!res.hasData && <Notice tone="warn">Ingredient purposes aren&apos;t available because the CosIng dataset hasn&apos;t been imported.</Notice>}
            <ul className="space-y-2">
              {res.results.map((r, i) => (
                <li key={i} className={`rounded-2xl border bg-white p-4 ${r.irritant ? "border-[#F2D3B3]" : "border-rose-light/50"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{r.inci_name ?? r.name}</p>
                    <div className="flex gap-1.5">
                      {r.irritant && <span className="rounded-full bg-[#FFF3E6] px-2.5 py-0.5 text-[11px] font-medium text-[#7A4B1F]">Possible irritant</span>}
                      {res.hasData && !r.found && <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] text-cocoa-soft">Not found</span>}
                    </div>
                  </div>
                  {r.functions && <p className="mt-1 text-sm text-cocoa-soft"><span className="text-cocoa">Purpose:</span> {r.functions.toLowerCase()}</p>}
                  {r.irritant && <p className="mt-1 text-sm text-[#7A4B1F]">{r.irritant}</p>}
                  {r.restriction && <p className="mt-1 text-xs text-cocoa-soft">EU restriction reference: {r.restriction}</p>}
                </li>
              ))}
            </ul>
            <p className="text-xs text-cocoa-soft">A flag means “patch test first”, not “unsafe”. Concentration and formulation matter. Source: EU CosIng database.</p>
          </div>
        )}
      </div>
    </div>
  );
}

const Stat = ({ label, value, highlight }: { label: string; value: number | string; highlight?: boolean }) => (
  <div className={`rounded-2xl p-4 text-center ${highlight ? "bg-[#FFF3E6]" : "bg-white"} shadow-soft`}>
    <p className="font-display text-3xl">{value}</p>
    <p className="text-[11px] uppercase tracking-wider text-cocoa-soft">{label}</p>
  </div>
);

// ---------------- Product card (Sephora-inspired studio editorial layout) ----------------
function cleanCategoryLabel(category: string | null) {
  if (!category) return null;
  const parts = category
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !/^(makeup|skincare|luxury|sephora skincare|korean skincare|k-beauty|beauty|cosmetics|open-beauty-facts|non-food-products)$/i.test(s));
  return parts.slice(0, 2).join(" · ") || category.split(",")[0]?.trim() || null;
}

function ProductCard({
  p,
  inCompare,
  onCompare,
  onOpenShades,
}: {
  p: Product;
  inCompare: boolean;
  onCompare: (r: Ref) => void;
  onOpenShades?: (brand: string, product: string) => void;
}) {
  const { user } = useUser();
  const [msg, setMsg] = useState<string | null>(null);
  const [imgBroken, setImgBroken] = useState(false);
  const flags = (p.ingredients_text ?? "").split(",").map((s) => s.trim()).filter((s) => irritantReason(s)).length;
  const catLabel = cleanCategoryLabel(p.category);
  const badgeText =
    p.collection === "kbeauty"
      ? "K-Beauty Edit"
      : p.collection === "sephskin"
      ? "Sephora Skincare"
      : p.is_luxury || p.collection === "luxury"
      ? "Luxury Edit"
      : p.source === "pakistani_products"
      ? "Pakistani Brand"
      : "International";
  const isCurated = Boolean(p.is_luxury || p.collection);

  async function save(kind: "product" | "wishlist") {
    if (!user) return setMsg("Log in to save products.");
    try {
      await api("/api/saved", { method: "POST", body: JSON.stringify({ kind, source: p.source, ref_id: p.id, label: `${p.brand ? p.brand + " · " : ""}${p.name}`.slice(0, 160), data: { price: p.price, currency: p.currency } }) });
      setMsg(kind === "wishlist" ? "Added to wishlist" : "Saved");
    } catch (e) { setMsg((e as Error).message); }
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-rose-light/60 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-rose/40 hover:shadow-glow">
      {/* Studio white product stage */}
      <div className="relative flex h-56 w-full items-center justify-center overflow-hidden bg-gradient-to-b from-white via-white to-[#FFF8F2]/60 p-5">
        <span
          className={`absolute left-3.5 top-3.5 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
            p.collection === "kbeauty"
              ? "border border-rose-light bg-blush/90 text-rose"
              : isCurated
              ? "border border-[#E8D5C4] bg-[#FFF8F2] text-cocoa"
              : p.source === "pakistani_products"
              ? "bg-blush text-rose"
              : "bg-cream text-cocoa-soft"
          }`}
        >
          {badgeText}
        </span>
        <button
          type="button"
          onClick={() => save("wishlist")}
          aria-label={`Add ${p.name} to wishlist`}
          className="absolute right-3.5 top-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-rose-light/70 bg-white/90 text-cocoa-soft shadow-sm transition hover:border-rose hover:bg-blush hover:text-rose"
        >
          <HeartIcon width={15} height={15} />
        </button>

        {p.image_url && !imgBroken ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={p.image_url}
            alt={`${p.brand ? p.brand + " " : ""}${p.name}`}
            className="h-full max-h-44 w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgBroken(true)}
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blush/70">
            <span className="font-display text-3xl text-rose">{(p.brand ?? p.name).charAt(0).toUpperCase()}</span>
          </div>
        )}
      </div>

      {/* Editorial product info */}
      <div className="flex flex-1 flex-col border-t border-rose-light/40 p-5">
        <p className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-rose">{p.brand ?? "Beauty Brand"}</p>
        <h3 className="mt-1 line-clamp-2 font-display text-lg font-medium leading-snug text-cocoa">{p.name}</h3>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-cocoa-soft">
          {p.price != null ? (
            <span className="font-semibold text-cocoa">{`${p.currency ?? ""} ${p.price.toLocaleString()}`}</span>
          ) : (
            catLabel && <span className="capitalize">{catLabel}</span>
          )}
          {p.extra && p.extra.length <= 24 && (
            <>
              <span aria-hidden>·</span>
              <span>{p.extra}</span>
            </>
          )}
        </div>

        {(Boolean(p.matched?.length) || flags > 0) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {p.matched?.slice(0, 3).map((m) => (
              <span key={m} className="rounded-full bg-blush px-2.5 py-0.5 text-[11px] text-rose">
                {m}
              </span>
            ))}
            {flags > 0 && (
              <span className="rounded-full bg-[#FFF3E6] px-2.5 py-0.5 text-[11px] text-[#7A4B1F]">
                {flags} possible irritant{flags > 1 ? "s" : ""}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <button type="button" onClick={() => onCompare({ source: p.source, id: p.id })} className={inCompare ? "btn-primary btn-sm" : "btn-ghost btn-sm"}>
            {inCompare ? "✓ Comparing" : "Compare"}
          </button>
          <button type="button" onClick={() => save("product")} className="btn-soft btn-sm" aria-label="Save product">
            <BookmarkIcon width={14} height={14} /> Save
          </button>
          {onOpenShades && p.brand && (p.is_luxury || p.collection === "luxury" || /makeup|lip|blush|foundation|eyeshadow/i.test(p.category ?? "")) && (
            <button type="button" onClick={() => onOpenShades(p.brand!, p.name)} className="btn-ghost btn-sm text-rose">
              Shades · Try on
            </button>
          )}
          {p.url && /^https?:\/\//.test(p.url) && (
            <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="ml-auto text-xs font-medium text-rose hover:underline">
              View ↗
            </a>
          )}
        </div>
        {msg && <p className="mt-2 text-xs text-cocoa-soft">{msg}</p>}
      </div>
    </article>
  );
}

// ---------------- Product finder ----------------
function Finder({ status, compare, onCompare, goCompare }: { status: Status; compare: Ref[]; onCompare: (r: Ref) => void; goCompare: () => void }) {
  const { user } = useUser();
  const [concern, setConcern] = useState<string>("");
  const [budget, setBudget] = useState<Budget | "">("");
  const [scope, setScope] = useState<"sephora_skincare" | "korean_skincare" | "intl_makeup" | "all" | "global" | "pk">("sephora_skincare");
  const [luxBrand, setLuxBrand] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ items: Product[]; budgetNote: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [profileHint, setProfileHint] = useState<{ budget: Budget | null; concern: string | null } | null>(null);
  const [shadeTarget, setShadeTarget] = useState<{ brand: string; product: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    api<{ profile: { budget: Budget | null; skin_concerns: string[] } }>("/api/profile")
      .then((d) => {
        const firstConcern = d.profile.skin_concerns?.find((c) => c in CONCERN_KEYWORDS) ?? null;
        if (d.profile.budget || firstConcern) setProfileHint({ budget: d.profile.budget, concern: firstConcern });
      })
      .catch(() => {});
  }, [user]);

  const search = useCallback(async (nextPage = 0, append = false) => {
    setBusy(true); setErr(null);
    const sp = new URLSearchParams();
    if (concern) sp.set("concern", concern);
    if (budget) sp.set("budget", budget);
    if (scope !== "all") sp.set("scope", scope);
    if ((scope === "intl_makeup" || scope === "sephora_skincare" || scope === "korean_skincare") && luxBrand) sp.set("brand", luxBrand);
    if (category) sp.set("category", category);
    if (q.trim()) sp.set("q", q.trim());
    if (nextPage > 0) sp.set("page", String(nextPage));
    try {
      const res = await api<{ items: Product[]; budgetNote: string | null }>(`/api/products?${sp}`);
      setPage(nextPage);
      setData((prev) => (append && prev ? { budgetNote: res.budgetNote, items: [...prev.items, ...res.items] } : res));
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }, [concern, budget, scope, luxBrand, category, q]);

  useEffect(() => {
    if (!status.db || (!status.products && !status.pakistani_products)) return;
    search(0, false);
  }, [concern, budget, scope, luxBrand, category, status.db, status.products, status.pakistani_products]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!status.db || (!status.products && !status.pakistani_products))
    return <EmptyState kind="products" title="No products yet" body="The product database hasn't been loaded. Once Open Beauty Facts and the Pakistani products list are imported, you can search by concern and budget here." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {([
            ["sephora_skincare", "Sephora Skincare"],
            ["korean_skincare", "Korean Skincare (K-Beauty)"],
            ["intl_makeup", "International Makeup"],
            ["pk", "Pakistani Brands"],
            ["all", "All Products"],
          ] as const).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setScope(v);
                setLuxBrand("");
                if (v !== "pk" && v !== "all" && budget) setBudget("");
                setCategory("");
              }}
              className={scope === v ? "chip-on" : "chip-off"}
            >
              {label}
            </button>
          ))}
        </div>
        {profileHint && (
          <button
            type="button"
            className="btn-soft btn-sm"
            onClick={() => {
              if (profileHint.concern) setConcern(profileHint.concern);
              if (profileHint.budget) { setBudget(profileHint.budget); setScope("all"); }
            }}
          >
            ✦ Match my Beauty Profile
          </button>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); search(0, false); }} className="card card-pad grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end">
        <div><label className="label" htmlFor="concern">Concern</label>
          <select id="concern" className="input" value={concern} onChange={(e) => setConcern(e.target.value)}>
            <option value="">Any concern</option>
            {Object.entries(CONCERN_KEYWORDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select></div>
        <div><label className="label" htmlFor="category">Category</label>
          <select id="category" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {scope === "intl_makeup" ? (
              <>
                <option value="lips">Lips (Lipsticks, Oils &amp; Tints)</option>
                <option value="cheeks">Cheeks (Blush, Bronzer &amp; Glow)</option>
                <option value="face">Complexion (Foundations &amp; Concealers)</option>
              </>
            ) : (
              <>
                <option value="cleanser">Cleansers</option>
                <option value="serum">Serums</option>
                <option value="moisturi">Moisturisers</option>
                <option value="sun">Sunscreens</option>
                <option value="makeup">Makeup (Lips, Blush, Base)</option>
              </>
            )}
          </select></div>
        <div><label className="label" htmlFor="budget">Budget</label>
          <select id="budget" className="input" value={budget} onChange={(e) => {
            const val = e.target.value as Budget | "";
            setBudget(val);
            if (val && scope !== "pk" && scope !== "all") setScope("all");
          }}>
            <option value="">Any budget</option>
            {(Object.keys(BUDGETS) as Budget[]).map((b) => <option key={b} value={b}>{BUDGETS[b].label}</option>)}
          </select></div>
        <div><label className="label" htmlFor="q">Name or brand</label><input id="q" className="input" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} placeholder={scope === "korean_skincare" ? "e.g. LANEIGE, COSRX, ANUA, Beauty of Joseon" : scope === "sephora_skincare" ? "e.g. Glow Recipe, Tatcha, The Ordinary, LANEIGE" : scope === "intl_makeup" ? "e.g. Dior, Chanel, rhode, Rare Beauty" : "e.g. CeraVe, Conatural"} /></div>
        <button className="btn-primary" disabled={busy}>{busy ? "Searching…" : "Find products"}</button>
      </form>
      {(scope === "sephora_skincare" || scope === "korean_skincare" || scope === "intl_makeup") && (
        <div className="rounded-3xl border border-rose-light/60 bg-white/90 p-5 shadow-soft">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="eyebrow">
                {scope === "korean_skincare" ? "Korean Skincare · K-Beauty Edit" : scope === "sephora_skincare" ? "Sephora Skincare & K-Beauty Edit" : "Luxury Makeup Boutique Edit"}
              </p>
              <p className="mt-0.5 text-xs text-cocoa-soft">
                {scope === "korean_skincare"
                  ? "Iconic Korean skincare essentials for hydration, glass-skin glow, and gentle barrier care."
                  : scope === "sephora_skincare"
                  ? "Curated Sephora skincare bestsellers and Korean K-Beauty icons with verified studio product imagery."
                  : "Curated studio catalog of iconic luxury makeup houses from our verified database."}
              </p>
            </div>
            {luxBrand && (
              <button type="button" onClick={() => setLuxBrand("")} className="text-xs font-medium text-rose hover:underline">
                Show all brands
              </button>
            )}
          </div>
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
            <button type="button" onClick={() => setLuxBrand("")} className={!luxBrand ? "chip-on whitespace-nowrap py-1.5 text-xs" : "chip-off whitespace-nowrap py-1.5 text-xs"}>
              {scope === "korean_skincare" ? "All K-Beauty" : scope === "sephora_skincare" ? "All Skincare" : "All Luxury"}
            </button>
            {(scope === "korean_skincare" ? KBEAUTY_BRAND_PILLS : scope === "sephora_skincare" ? SEPHORA_SKINCARE_BRAND_PILLS : LUXURY_BRAND_PILLS).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setLuxBrand(luxBrand === b ? "" : b)}
                className={luxBrand === b ? "chip-on whitespace-nowrap py-1.5 text-xs" : "chip-off whitespace-nowrap py-1.5 text-xs"}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      )}
      {concern && <p className="text-xs text-cocoa-soft">Matching products whose ingredient list contains: {CONCERN_KEYWORDS[concern].include.join(", ")}{CONCERN_KEYWORDS[concern].exclude ? ` — and excluding ${CONCERN_KEYWORDS[concern].exclude!.join(", ")}` : ""}.</p>}
      {data?.budgetNote && <Notice>{data.budgetNote}</Notice>}
      {err && <Notice tone="error">{err}</Notice>}
      {busy && !data ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-44" />)}</div> : data && (
        data.items.length === 0 ? (
          scope === "intl_makeup" ? (
            <EmptyState
              kind="products"
              title="No high-end products found yet"
              body="No matching luxury makeup entries were found for these filters in the current database. Try clearing filters, or import additional Open Beauty Facts / luxury makeup CSV rows with scripts/import-csv.mjs."
            />
          ) : (
            <EmptyState kind="products" title="No matches" body="No products in our database match these filters. Try a different concern, category, or budget." />
          )
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((p) => (
                <ProductCard
                  key={`${p.source}-${p.id}`}
                  p={p}
                  inCompare={compare.some((c) => c.id === p.id && c.source === p.source)}
                  onCompare={onCompare}
                  onOpenShades={scope === "intl_makeup" || p.is_luxury ? (brand, product) => setShadeTarget({ brand, product }) : undefined}
                />
              ))}
            </div>
            {data.items.length >= (page + 1) * 24 && (
              <div className="flex justify-center">
                <button type="button" onClick={() => search(page + 1, true)} disabled={busy} className="btn-ghost">{busy ? "Loading…" : "Load more products"}</button>
              </div>
            )}
          </>
        )
      )}
      {compare.length > 0 && (
        <div className="sticky bottom-20 z-30 flex justify-center lg:bottom-6">
          <button onClick={goCompare} className="btn-primary shadow-glow">Compare {compare.length} product{compare.length > 1 ? "s" : ""} →</button>
        </div>
      )}
      {shadeTarget && (
        <BrandShadesModal brand={shadeTarget.brand} product={shadeTarget.product} onClose={() => setShadeTarget(null)} />
      )}
    </div>
  );
}

// ---------------- Compare ----------------
function Compare({ refs, onRemove, goFind }: { refs: Ref[]; onRemove: (r: Ref) => void; goFind: () => void }) {
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => {
    if (!refs.length) { setItems([]); return; }
    api<{ items: Product[] }>(`/api/products?ids=${refs.map((r) => `${r.source}:${r.id}`).join(",")}`).then((d) => setItems(d.items)).catch(() => setItems([]));
  }, [refs]);
  if (!refs.length) return (
    <div className="text-center"><EmptyState kind="compare" title="Nothing to compare yet" body="Tap “Compare” on up to three products in the Product finder or Pakistani products." /><button className="btn-primary mt-5" onClick={goFind}>Find products</button></div>
  );
  if (!items) return <div className="skeleton h-64" />;
  const lists = items.map((p) => (p.ingredients_text ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
  const shared = lists.length > 1 ? lists[0].filter((i) => lists.every((l) => l.includes(i))) : [];
  const rows: [string, (p: Product, i: number) => React.ReactNode][] = [
    ["Brand", (p) => p.brand ?? "—"],
    ["Price", (p) => (p.price != null ? `${p.currency ?? ""} ${p.price.toLocaleString()}` : "Not listed")],
    ["Category", (p) => p.category?.split(",")[0] ?? "—"],
    ["Ingredients", (_p, i) => (lists[i].length ? `${lists[i].length} listed` : "No list")],
    ["Possible irritants", (_p, i) => { const f = lists[i].filter((x) => irritantReason(x)); return f.length ? f.join(", ") : "None flagged"; }],
    ["Key actives", (_p, i) => { const k = lists[i].filter((x) => Object.values(CONCERN_KEYWORDS).some((c) => c.include.some((w) => x.includes(w)))); return k.length ? [...new Set(k)].slice(0, 6).join(", ") : "—"; }],
  ];
  return (
    <div className="space-y-4">
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-rose-light/50">
              <th className="w-40 p-5" />
              {items.map((p) => (
                <th key={`${p.source}-${p.id}`} className="p-5 align-top font-normal">
                  <p className="font-display text-lg leading-snug text-cocoa">{p.name}</p>
                  <button className="mt-1 text-xs text-rose" onClick={() => onRemove({ source: p.source, id: p.id })}>Remove</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, fn]) => (
              <tr key={label} className="border-b border-rose-light/30 last:border-0">
                <th className="p-5 text-xs font-medium uppercase tracking-wider text-cocoa-soft">{label}</th>
                {items.map((p, i) => <td key={`${p.source}-${p.id}`} className="p-5 align-top">{fn(p, i)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {items.length > 1 && <Notice>{shared.length ? `Shared ingredients: ${shared.slice(0, 15).join(", ")}${shared.length > 15 ? "…" : ""}` : "These products share no ingredients."}</Notice>}
    </div>
  );
}

// ---------------- Pakistani products ----------------
function Pakistani({ status, compare, onCompare }: { status: Status; compare: Ref[]; onCompare: (r: Ref) => void }) {
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [data, setData] = useState<{ hasData: boolean; items: (Omit<Product, "source" | "price" | "currency" | "extra"> & { price_pkr: number | null; where_to_buy: string | null; concerns: string | null })[]; categories: string[] } | null>(null);
  useEffect(() => {
    if (!status.db) return;
    const t = setTimeout(() => {
      const sp = new URLSearchParams();
      if (category) sp.set("category", category);
      if (q.trim()) sp.set("q", q.trim());
      api<NonNullable<typeof data>>(`/api/pakistani-products?${sp}`).then(setData).catch(() => setData({ hasData: false, items: [], categories: [] }));
    }, 250);
    return () => clearTimeout(t);
  }, [category, q, status.db]);

  if (!status.db || !status.pakistani_products)
    return <EmptyState kind="pakistan" title="Pakistani products coming soon" body="This section shows local brands from a manually curated list. It will fill in once the pakistani_products data is added." />;
  if (!data) return <div className="skeleton h-64" />;
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input className="input sm:max-w-xs" placeholder="Search name or brand" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} aria-label="Search" />
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <button className={!category ? "chip-on" : "chip-off"} onClick={() => setCategory("")}>All</button>
          {data.categories.map((c) => <button key={c} className={category === c ? "chip-on whitespace-nowrap" : "chip-off whitespace-nowrap"} onClick={() => setCategory(c)}>{c}</button>)}
        </div>
      </div>
      {data.items.length === 0 ? <EmptyState title="No matches" body="Try another search or category." /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((p) => {
            const prod: Product = { ...p, source: "pakistani_products", price: p.price_pkr, currency: "PKR", extra: p.where_to_buy, matched: p.concerns?.split(",").map((s) => s.trim()).filter(Boolean) };
            return <ProductCard key={p.id} p={prod} inCompare={compare.some((c) => c.id === p.id && c.source === "pakistani_products")} onCompare={onCompare} />;
          })}
        </div>
      )}
    </div>
  );
}
