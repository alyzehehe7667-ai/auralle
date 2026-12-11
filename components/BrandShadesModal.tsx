"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CloseIcon } from "./icons";

export type BrandShadeItem = {
  id: number;
  brand: string;
  product: string | null;
  shade_name: string;
  category: "lipstick" | "blush" | "foundation" | "eyeshadow";
  hex: string;
  finish: string | null;
  undertone: string | null;
  source: string | null;
};

type ShadeApiResponse = {
  hasData: boolean;
  matchedBy?: "product" | "brand" | "all";
  shades: BrandShadeItem[];
  columns: string[];
  importCommand: string;
};

export function buildTryOnHref(s: BrandShadeItem) {
  const sp = new URLSearchParams({
    tab: "tryon",
    shadeHex: s.hex,
    shadeName: s.shade_name,
    shadeBrand: s.brand,
    shadeCat: s.category,
  });
  if (s.product) sp.set("shadeProduct", s.product);
  if (s.finish) sp.set("shadeFinish", s.finish);
  return `/color-studio?${sp.toString()}`;
}

export function BrandShadesModal({
  brand,
  product,
  onClose,
  onDirectTryOn,
}: {
  brand: string;
  product?: string | null;
  onClose: () => void;
  onDirectTryOn?: (shade: BrandShadeItem) => void;
}) {
  const [data, setData] = useState<ShadeApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<BrandShadeItem | null>(null);

  useEffect(() => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (brand) sp.set("brand", brand);
    if (product) sp.set("product", product);
    fetch(`/api/makeup-shades?${sp.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ShadeApiResponse | null) => {
        setData(d);
        setSelected(d?.shades?.[0] ?? null);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [brand, product]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-cocoa/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${brand} shades`}>
      <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-4xl border border-rose-light bg-white p-6 shadow-soft sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">{brand}</p>
            <h3 className="mt-1 text-2xl font-semibold text-cocoa">{product || `${brand} Shades`}</h3>
            <p className="mt-1 text-xs text-cocoa-soft">
              Approximate shade preview. Real colour may differ by screen, lighting and finish. Brand name shown for reference only (no partnership implied).
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full bg-cream p-2 text-cocoa hover:bg-blush hover:text-rose" aria-label="Close">
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="skeleton h-40" />
          ) : !data || data.shades.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-rose-light bg-cream/60 p-6 text-center">
              <h4 className="font-display text-xl font-semibold text-cocoa">No imported shades for {brand} yet</h4>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-cocoa-soft">
                Auralle only displays real shades that you import — we never invent brand shades or hex values.
              </p>
              <div className="mt-4 rounded-2xl bg-white p-4 text-left text-xs text-cocoa-soft">
                <p className="font-semibold text-cocoa">How to import shades:</p>
                <p className="mt-1">
                  1. Fill a CSV using template <code className="rounded bg-cream px-1.5 py-0.5 text-cocoa">data/makeup_shades.template.csv</code> with columns:{" "}
                  <code className="rounded bg-cream px-1.5 py-0.5 text-cocoa">
                    {(data?.columns ?? ["brand", "product", "shade_name", "category", "hex", "finish", "undertone", "source"]).join(", ")}
                  </code>
                </p>
                <p className="mt-1.5">
                  2. Run:{" "}
                  <code className="rounded bg-cream px-1.5 py-0.5 text-cocoa">
                    {data?.importCommand ?? "npm run db:import -- makeup_shades data/your-shades.csv"}
                  </code>
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {data.shades.map((s) => {
                  const active = selected?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelected(s)}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                        active ? "border-rose bg-blush/50 ring-2 ring-rose-light" : "border-rose-light/60 bg-cream/50 hover:border-rose"
                      }`}
                    >
                      <span className="h-9 w-9 shrink-0 rounded-full border-2 border-white shadow-sm" style={{ background: s.hex }} />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-cocoa">{s.shade_name}</span>
                        <span className="block truncate text-[11px] capitalize text-cocoa-soft">
                          {[s.category, s.finish].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {selected && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream p-4">
                  <div className="flex items-center gap-3">
                    <span className="h-12 w-12 rounded-full border-2 border-white shadow-soft" style={{ background: selected.hex }} />
                    <div>
                      <p className="text-sm font-semibold text-cocoa">
                        {selected.brand} · {selected.shade_name}
                      </p>
                      <p className="text-xs capitalize text-cocoa-soft">
                        {[selected.category, selected.finish, selected.undertone ? `${selected.undertone} undertone` : null, selected.hex].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                  {onDirectTryOn ? (
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => {
                        onDirectTryOn(selected);
                        onClose();
                      }}
                    >
                      Try on in mirror ✦
                    </button>
                  ) : (
                    <Link href={buildTryOnHref(selected)} className="btn-primary btn-sm" onClick={onClose}>
                      Try on ✦
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
