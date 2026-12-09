"use client";
import { useState } from "react";

export type OverviewResponse = {
  range: "7d" | "30d" | "90d";
  admin: { id: string; name: string; email: string; configuredAdminEmail: string | null };
  counts: {
    users: number;
    new_users: number;
    active_users: number;
    scans: number;
    photos_total: number;
    photos_shared: number;
    journals: number;
    saved_routines: number;
    saved_total: number;
    products: number;
    pakistani_products: number;
    ingredients: number;
    skin_tones: number;
    chat_requests: number;
    chat_errors: number;
    chat_avg_ms: number | null;
  };
  series: {
    users: { day: string; count: number }[];
    scans: { day: string; count: number }[];
    chats: { day: string; count: number; errors: number }[];
  };
  skinScan: {
    skinTypes: { label: string; count: number }[];
    topConcerns: { label: string; count: number }[];
  };
  chatbot: {
    topics: { topic: string; count: number; avg_ms: number }[];
    errors: { error_code: string; status_code: number; count: number }[];
  };
  engagement: {
    popularSaved: { kind: string; label: string; source: string | null; count: number }[];
    routineChecks: { count: number; am_count: number; pm_count: number };
    featureUsage: { feature: string; count: number }[];
  };
  recentActivity: { kind: string; title: string; detail: string; created_at: string }[];
};

export function StatCard({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-3xl border p-5 shadow-soft transition hover:-translate-y-0.5 ${
        accent
          ? "border-rose bg-gradient-to-br from-[#AD456F] to-[#8F3258] text-white"
          : "border-rose-light/60 bg-white/95 text-cocoa"
      }`}
    >
      <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${accent ? "text-white/80" : "text-cocoa-soft"}`}>
        {label}
      </p>
      <p className={`mt-2 font-display text-3xl font-semibold ${accent ? "text-white" : "text-cocoa"}`}>
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      {hint && <p className={`mt-1 text-xs ${accent ? "text-white/80" : "text-cocoa-soft"}`}>{hint}</p>}
    </div>
  );
}

export function AreaSparkChart({
  title,
  subtitle,
  data,
  color = "#AD456F",
}: {
  title: string;
  subtitle?: string;
  data: { day: string; count: number; secondary?: number }[];
  color?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((a, b) => a + b.count, 0);
  const w = 520;
  const h = 150;
  const padX = 12;
  const padY = 14;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const pts = data.map((d, i) => {
    const x = padX + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = padY + innerH - (d.count / max) * innerH;
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = pts.length
    ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padY + innerH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padY + innerH).toFixed(1)} Z`
    : "";

  const active = hoverIdx !== null ? pts[hoverIdx] : pts[pts.length - 1];

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold text-cocoa">{title}</h3>
          {subtitle && <p className="text-xs text-cocoa-soft">{subtitle}</p>}
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-semibold text-rose">{total.toLocaleString()}</p>
          {active && (
            <p className="text-[11px] text-cocoa-soft">
              {active.day}: <strong className="text-cocoa">{active.count}</strong>
              {typeof active.secondary === "number" && active.secondary > 0 ? ` (${active.secondary} errors)` : ""}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full overflow-visible" role="img" aria-label={title}>
          <defs>
            <linearGradient id={`grad-${title.replace(/\W+/g, "")}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75, 1].map((g) => {
            const gy = padY + innerH * (1 - g);
            return <line key={g} x1={padX} x2={w - padX} y1={gy} y2={gy} stroke="#F6D5E2" strokeDasharray="3 4" strokeWidth="1" />;
          })}
          {areaPath && <path d={areaPath} fill={`url(#grad-${title.replace(/\W+/g, "")})`} />}
          {linePath && <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
          {pts.map((p, i) => (
            <g key={p.day}>
              <rect
                x={p.x - Math.max(6, innerW / Math.max(1, pts.length * 2))}
                y={0}
                width={Math.max(12, innerW / Math.max(1, pts.length))}
                height={h}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
              {(hoverIdx === i || p.count > 0) && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoverIdx === i ? 5 : 2.8}
                  fill={hoverIdx === i ? "#49333B" : color}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              )}
            </g>
          ))}
        </svg>
        <div className="mt-1 flex justify-between text-[11px] text-cocoa-soft">
          <span>{data[0]?.day ?? ""}</span>
          <span>{data[Math.floor(data.length / 2)]?.day ?? ""}</span>
          <span>{data[data.length - 1]?.day ?? ""}</span>
        </div>
      </div>
    </div>
  );
}

export function HorizontalBars({
  title,
  items,
  emptyText = "No recorded activity yet in this range.",
}: {
  title: string;
  items: { label: string; count: number; meta?: string }[];
  emptyText?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="card p-5 sm:p-6">
      <h3 className="font-display text-lg font-semibold text-cocoa">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-cream px-4 py-6 text-center text-sm text-cocoa-soft">{emptyText}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const pct = Math.max(4, Math.round((item.count / max) * 100));
            return (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium capitalize text-cocoa">{item.label}</span>
                  <span className="text-cocoa-soft">
                    {item.count.toLocaleString()} {item.meta ? `· ${item.meta}` : ""}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-blush">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#AD456F] to-[#D97EA3] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
