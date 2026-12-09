"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { useUser } from "@/components/UserProvider";
import { Notice } from "@/components/ui";
import type { OverviewResponse } from "./AdminCharts";
import {
  ChatbotAnalyticsSection,
  OverviewSection,
  SkinScanAnalyticsSection,
  WebsiteAnalyticsSection,
} from "./AdminOverviewAnalytics";
import { PhotosGallerySection, UsersSection } from "./AdminUsersPhotos";
import { IngredientsSection, ProductsSection } from "./AdminCatalog";
import { ColorStudioManager, GlowRoutineManager } from "./AdminStudioRoutine";

type TabId =
  | "overview"
  | "users"
  | "photos"
  | "products"
  | "ingredients"
  | "scans"
  | "routines"
  | "chatbot"
  | "studio"
  | "analytics"
  | "settings";

const TABS: { id: TabId; label: string; group: string }[] = [
  { id: "overview", label: "Overview", group: "Core" },
  { id: "analytics", label: "Website Analytics", group: "Core" },
  { id: "users", label: "Users", group: "Community" },
  { id: "photos", label: "User Photos", group: "Community" },
  { id: "products", label: "Products", group: "Catalog" },
  { id: "ingredients", label: "Ingredients", group: "Catalog" },
  { id: "scans", label: "Skin Scan Analytics", group: "Intelligence" },
  { id: "routines", label: "Glow Routine", group: "Editorial" },
  { id: "chatbot", label: "Ask Auralle", group: "Intelligence" },
  { id: "studio", label: "Color Studio", group: "Editorial" },
  { id: "settings", label: "Admin Settings", group: "Security" },
];

export function AdminDashboard() {
  const { user, loading, refresh, setUser } = useUser();
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("overview");
  const [range, setRange] = useState<"7d" | "30d" | "90d">("30d");
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  const isAdmin = Boolean(user && (user.isAdmin ?? user.role === "admin"));

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setErr(null);
    try {
      const res = await api<OverviewResponse>(`/api/admin?range=${range}`);
      setData(res);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [isAdmin, range]);

  useEffect(() => {
    load();
  }, [load]);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    await refresh();
    router.push("/login?next=/admin");
  }

  if (loading) return <div className="skeleton h-80" />;

  if (!user) {
    return (
      <div className="card card-pad mx-auto max-w-lg text-center">
        <p className="eyebrow">Administrator Sign-In</p>
        <h2 className="mt-2 text-2xl font-semibold">Sign in to Auralle Admin</h2>
        <p className="mt-2 text-sm text-cocoa-soft">
          Sign in with your authorized administrator account to manage Auralle products, ingredients, analytics, and consented photos.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/login?next=/admin" className="btn-primary">
            Admin Login
          </Link>
          <Link href="/" className="btn-ghost">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="card card-pad mx-auto max-w-lg text-center">
        <p className="eyebrow">Restricted Area</p>
        <h2 className="mt-2 text-2xl font-semibold">Admin privileges required</h2>
        <p className="mt-2 text-sm text-cocoa-soft">
          You are signed in as <strong>{user.email}</strong>, which is a standard account. Only the configured administrator account can access this dashboard.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/profile" className="btn-primary">
            Go to My Profile
          </Link>
          <button type="button" className="btn-ghost" onClick={logout}>
            Switch account
          </button>
        </div>
      </div>
    );
  }

  if (err && !data) return <Notice tone="error">{err}</Notice>;
  if (!data) return <div className="skeleton h-96" />;

  return (
    <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
      {/* Mobile switcher */}
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-rose-light bg-white p-4 shadow-soft lg:hidden">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose">Admin Section</p>
          <p className="font-display text-lg font-semibold text-cocoa">{TABS.find((t) => t.id === tab)?.label}</p>
        </div>
        <button type="button" className="btn-soft btn-sm" onClick={() => setMobileMenu((s) => !s)}>
          {mobileMenu ? "Close menu" : "All sections"}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`${mobileMenu ? "block" : "hidden"} lg:block`}>
        <div className="sticky top-24 space-y-4 rounded-4xl border border-rose-light/70 bg-white/95 p-5 shadow-soft backdrop-blur-sm">
          <div className="rounded-3xl bg-gradient-to-br from-[#FCE8EF] to-[#FFF8F2] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-rose">Auralle Studio</p>
            <p className="mt-1 font-display text-lg font-semibold text-cocoa">{user.name}</p>
            <p className="truncate text-xs text-cocoa-soft">{user.email}</p>
          </div>

          <nav className="space-y-1" aria-label="Admin sections">
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMobileMenu(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm transition ${
                    active ? "bg-rose font-medium text-white shadow-glow" : "text-cocoa-soft hover:bg-blush hover:text-rose"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === "photos" && data.counts.photos_shared > 0 && (
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${active ? "bg-white/25 text-white" : "bg-blush text-rose"}`}>
                      {data.counts.photos_shared}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-rose-light/60 pt-3">
            <button type="button" onClick={logout} className="btn-ghost btn-sm w-full">
              Secure logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 space-y-6">
        {err && <Notice tone="error">{err}</Notice>}

        {tab === "overview" && (
          <OverviewSection data={data} range={range} onRangeChange={setRange} onNavigate={(next) => setTab(next as TabId)} />
        )}
        {tab === "analytics" && <WebsiteAnalyticsSection data={data} range={range} onRangeChange={setRange} />}
        {tab === "users" && <UsersSection currentAdminId={user.id} />}
        {tab === "photos" && <PhotosGallerySection />}
        {tab === "products" && <ProductsSection onChanged={load} />}
        {tab === "ingredients" && <IngredientsSection onChanged={load} />}
        {tab === "scans" && <SkinScanAnalyticsSection data={data} range={range} onRangeChange={setRange} />}
        {tab === "routines" && <GlowRoutineManager overview={data} />}
        {tab === "chatbot" && <ChatbotAnalyticsSection data={data} range={range} onRangeChange={setRange} />}
        {tab === "studio" && <ColorStudioManager />}
        {tab === "settings" && <AdminSettingsSection data={data} onLogout={logout} />}
      </main>
    </div>
  );
}

function AdminSettingsSection({ data, onLogout }: { data: OverviewResponse; onLogout: () => void }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Admin Settings</p>
        <h2 className="text-2xl font-semibold sm:text-3xl">Security &amp; administrator profile</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card card-pad space-y-4">
          <h3 className="text-xl font-semibold">Administrator identity</h3>
          <div className="space-y-2 text-sm">
            <p><strong className="text-cocoa">Name:</strong> <span className="text-cocoa-soft">{data.admin.name}</span></p>
            <p><strong className="text-cocoa">Active Admin Email:</strong> <span className="text-cocoa-soft">{data.admin.email}</span></p>
            <p>
              <strong className="text-cocoa">ADMIN_EMAIL Lock:</strong>{" "}
              <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-medium text-rose">
                {data.admin.configuredAdminEmail ?? "Role-based (set ADMIN_EMAIL env var to lock strictly)"}
              </span>
            </p>
            <p><strong className="text-cocoa">Role Verification:</strong> <span className="text-cocoa-soft">Server-side HTTP-only session + database status check</span></p>
          </div>
          <div className="pt-2">
            <button type="button" className="btn-primary" onClick={onLogout}>
              Log out of Admin Dashboard
            </button>
          </div>
        </div>

        <div className="card card-pad space-y-3">
          <h3 className="text-xl font-semibold">Active security guardrails</h3>
          <ul className="space-y-2.5 text-xs text-cocoa-soft">
            <li className="rounded-2xl bg-cream px-4 py-2.5">
              ✓ Ordinary users cannot self-promote or access any `/api/admin/**` routes (returns HTTP 403).
            </li>
            <li className="rounded-2xl bg-cream px-4 py-2.5">
              ✓ Password hashes, session tokens, and API keys (NVIDIA / Neon) are never exposed in responses.
            </li>
            <li className="rounded-2xl bg-cream px-4 py-2.5">
              ✓ User photos are strictly hidden unless `admin_consent = true` is explicitly opted in by the owner.
            </li>
            <li className="rounded-2xl bg-cream px-4 py-2.5">
              ✓ Ask Auralle stores anonymous telemetry counts &amp; latency only — private chat conversations stay private.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
