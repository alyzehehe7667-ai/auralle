"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Notice } from "@/components/ui";

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  created_at: string;
  skin_type: string | null;
  scans_count: number;
  routines_count: number;
  shared_photos_count: number;
};

type UserDetail = {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    created_at: string;
    skin_type: string | null;
    skin_concerns: string[] | null;
    sensitivity: string | null;
    hair_type: string | null;
    makeup_style: string | null;
    budget: string | null;
    photo_consent: boolean | null;
  };
  savedItems: { id: number; kind: string; source: string | null; label: string; created_at: string }[];
  stats: { scans: number; journals: number; routine_checks: number; photos_total: number; photos_shared: number };
};

export function UsersSection({ currentAdminId }: { currentAdminId: string }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "suspended">("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (status !== "all") sp.set("status", status);
    if (from) sp.set("from", from);
    if (to) sp.set("to", to);
    try {
      const d = await api<{ users: UserRow[] }>(`/api/admin/users?${sp}`);
      setUsers(d.users);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [q, status, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  async function inspectUser(id: string) {
    setMsg(null);
    try {
      const d = await api<UserDetail>(`/api/admin/users?id=${id}`);
      setDetail(d);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function updateUser(u: UserRow, patch: { status?: "active" | "suspended"; role?: "user" | "admin" }) {
    setMsg(null);
    try {
      await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ user_id: u.id, ...patch }) });
      setMsg(`Updated ${u.name}.`);
      load();
      if (detail?.user.id === u.id) inspectUser(u.id);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">User Management</p>
        <h2 className="text-2xl font-semibold sm:text-3xl">Registered users &amp; profiles</h2>
      </div>

      {msg && <Notice>{msg}</Notice>}

      <div className="card p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-4">
          <input
            className="input"
            placeholder="Search name or email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search users"
          />
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as "all" | "active" | "suspended")} aria-label="Filter status">
            <option value="all">All statuses</option>
            <option value="active">Active only</option>
            <option value="suspended">Suspended only</option>
          </select>
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Registered from" />
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Registered to" />
        </div>
      </div>

      <div className="card p-4 sm:p-6">
        {loading ? (
          <div className="skeleton h-48" />
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-sm text-cocoa-soft">No matching users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rose-light text-xs uppercase text-cocoa-soft">
                <tr>
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Skin type</th>
                  <th className="py-2.5 pr-4">Activity</th>
                  <th className="py-2.5 pr-4">Status / Role</th>
                  <th className="py-2.5 pr-4">Joined</th>
                  <th className="py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-light/40">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-cocoa">{u.name}</p>
                      <p className="text-xs text-cocoa-soft">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4 capitalize text-xs text-cocoa-soft">{u.skin_type ?? "Not set"}</td>
                    <td className="py-3 pr-4 text-xs text-cocoa-soft">
                      {u.scans_count} scans · {u.routines_count} routines · {u.shared_photos_count} shared photos
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.status === "suspended" ? "bg-[#FBE4E4] text-[#8A2E2E]" : "bg-[#E6F4EA] text-[#2B6B46]"
                          }`}
                        >
                          {u.status}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${u.role === "admin" ? "bg-rose text-white" : "bg-blush text-rose"}`}>
                          {u.role}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-cocoa-soft">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="btn-soft btn-sm" onClick={() => inspectUser(u.id)}>
                          Profile
                        </button>
                        {u.id !== currentAdminId && (
                          <button
                            type="button"
                            className="btn-ghost btn-sm"
                            onClick={() => updateUser(u, { status: u.status === "active" ? "suspended" : "active" })}
                          >
                            {u.status === "active" ? "Suspend" : "Activate"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cocoa/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-4xl bg-white p-6 shadow-soft sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">User profile</p>
                <h3 className="mt-1 text-2xl font-semibold">{detail.user.name}</h3>
                <p className="text-xs text-cocoa-soft">{detail.user.email} · Joined {new Date(detail.user.created_at).toLocaleDateString()}</p>
              </div>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setDetail(null)}>
                Close
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-cream p-4 text-xs">
                <p className="font-semibold uppercase text-cocoa-soft">Beauty Preferences</p>
                <p className="mt-2"><strong>Skin type:</strong> <span className="capitalize">{detail.user.skin_type ?? "Not set"}</span></p>
                <p className="mt-1"><strong>Concerns:</strong> {(detail.user.skin_concerns ?? []).join(", ") || "None set"}</p>
                <p className="mt-1"><strong>Sensitivity:</strong> {detail.user.sensitivity ?? "Not set"}</p>
                <p className="mt-1"><strong>Budget / Style:</strong> {[detail.user.budget, detail.user.makeup_style].filter(Boolean).join(" · ") || "Not set"}</p>
                <p className="mt-1"><strong>Photo storage consent:</strong> {detail.user.photo_consent ? "Enabled" : "Off"}</p>
              </div>
              <div className="rounded-2xl bg-cream p-4 text-xs">
                <p className="font-semibold uppercase text-cocoa-soft">Account Activity</p>
                <p className="mt-2"><strong>Skin scans:</strong> {detail.stats.scans}</p>
                <p className="mt-1"><strong>Journal entries:</strong> {detail.stats.journals}</p>
                <p className="mt-1"><strong>Routine step check-ins:</strong> {detail.stats.routine_checks}</p>
                <p className="mt-1"><strong>Photos:</strong> {detail.stats.photos_shared} shared / {detail.stats.photos_total} total</p>
              </div>
            </div>

            <div className="mt-5">
              <p className="label">Saved routines &amp; items ({detail.savedItems.length})</p>
              {detail.savedItems.length === 0 ? (
                <p className="rounded-2xl bg-cream p-4 text-xs text-cocoa-soft">No saved items or routines yet.</p>
              ) : (
                <ul className="space-y-2">
                  {detail.savedItems.map((it) => (
                    <li key={it.id} className="flex items-center justify-between rounded-2xl bg-cream px-4 py-2.5 text-xs">
                      <span>
                        <span className="mr-2 rounded-full bg-blush px-2 py-0.5 text-[10px] font-semibold uppercase text-rose">{it.kind}</span>
                        {it.label}
                      </span>
                      <span className="text-cocoa-soft">{new Date(it.created_at).toLocaleDateString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type SharedPhoto = {
  id: number;
  user_id: string;
  user_name: string;
  user_email: string;
  kind: string;
  note: string | null;
  taken_on: string;
  admin_consent: boolean;
  admin_consent_at: string | null;
};

export function PhotosGallerySection() {
  const [photos, setPhotos] = useState<SharedPhoto[]>([]);
  const [summary, setSummary] = useState<{ total_photos: number; shared_photos: number; private_photos: number }>({
    total_photos: 0,
    shared_photos: 0,
    private_photos: 0,
  });
  const [contributors, setContributors] = useState<{ id: string; name: string; shared_count: number }[]>([]);
  const [userId, setUserId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [fullPhoto, setFullPhoto] = useState<SharedPhoto | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (userId) sp.set("userId", userId);
    if (from) sp.set("from", from);
    if (to) sp.set("to", to);
    try {
      const d = await api<{
        photos: SharedPhoto[];
        summary: { total_photos: number; shared_photos: number; private_photos: number };
        contributors: { id: string; name: string; shared_count: number }[];
      }>(`/api/admin/photos?${sp}`);
      setPhotos(d.photos);
      if (d.summary) setSummary(d.summary);
      setContributors(d.contributors ?? []);
    } finally {
      setLoading(false);
    }
  }, [userId, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">User Photos Gallery</p>
          <h2 className="text-2xl font-semibold sm:text-3xl">Consented user photos</h2>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-blush px-3.5 py-1.5 font-medium text-rose">
            {summary.shared_photos} Shared with admin
          </span>
          <span className="rounded-full border border-beige bg-white px-3.5 py-1.5 text-cocoa-soft">
            {summary.private_photos} Private (hidden)
          </span>
        </div>
      </div>

      <div className="rounded-3xl border border-rose-light bg-blush/50 px-5 py-4 text-xs text-cocoa">
        <strong>Strict Consent Protection:</strong> Only photos where the user explicitly checked &ldquo;I agree to share this selected photo with Auralle&apos;s administrator&rdquo; appear below. Private Skin Scan photos remain completely hidden, and withdrawing consent immediately removes access.
      </div>

      <div className="card p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-3">
          <select className="input" value={userId} onChange={(e) => setUserId(e.target.value)} aria-label="Filter by user">
            <option value="">All consenting users ({contributors.length})</option>
            {contributors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.shared_count})
              </option>
            ))}
          </select>
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        </div>
      </div>

      {loading ? (
        <div className="skeleton h-64" />
      ) : photos.length === 0 ? (
        <div className="card card-pad text-center">
          <h3 className="text-xl font-semibold">No shared photos yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-cocoa-soft">
            When users opt in with the admin-sharing checkbox in Skin Scan or My Glow, their consented photos will appear here securely.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((p) => (
            <div key={p.id} className="card overflow-hidden p-3.5 transition hover:-translate-y-0.5 hover:shadow-glow">
              <button
                type="button"
                onClick={() => setFullPhoto(p)}
                className="group relative block aspect-square w-full overflow-hidden rounded-2xl bg-blush text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/admin/photos/${p.id}`}
                  alt={`Consented ${p.kind} photo by ${p.user_name}`}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-rose shadow">
                  Shared with consent
                </span>
              </button>
              <div className="mt-3 px-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-cocoa">{p.user_name}</p>
                  <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] capitalize text-rose">{p.kind}</span>
                </div>
                <p className="mt-0.5 text-xs text-cocoa-soft">Uploaded {new Date(p.taken_on).toLocaleDateString()}</p>
                {p.note && <p className="mt-1 truncate text-xs text-cocoa-soft">&ldquo;{p.note}&rdquo;</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {fullPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-cocoa/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-4xl bg-white p-5 shadow-soft sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Consented photo · {fullPhoto.kind}</p>
                <h3 className="text-xl font-semibold text-cocoa">{fullPhoto.user_name}</h3>
                <p className="text-xs text-cocoa-soft">
                  {fullPhoto.user_email} · Taken {new Date(fullPhoto.taken_on).toLocaleDateString()}
                </p>
              </div>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setFullPhoto(null)}>
                Close
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/admin/photos/${fullPhoto.id}`}
              alt={`Full size photo by ${fullPhoto.user_name}`}
              className="max-h-[65vh] w-full rounded-3xl bg-cream object-contain"
            />
            {fullPhoto.note && <p className="mt-3 text-sm text-cocoa-soft">Note: {fullPhoto.note}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
