"use client";
// Small browser helpers: API fetch + local (per-device) storage.

export async function api<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error ?? `Request failed (${res.status})`) as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = (data as { code?: string }).code;
    throw err;
  }
  return data as T;
}

export function localGet<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(`auralle:${key}`);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function localSet(key: string, value: unknown) {
  try {
    window.localStorage.setItem(`auralle:${key}`, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}
export function localRemove(key: string) {
  try {
    window.localStorage.removeItem(`auralle:${key}`);
  } catch {
    /* ignore */
  }
}

export type StoredScan = {
  created_at: string;
  skin_type: string;
  oiliness: number;
  dryness: number;
  redness: number | null;
  unevenness: number | null;
  tone_hex: string | null;
  lab_l: number | null;
  lab_a: number | null;
  lab_b: number | null;
  ita: number | null;
  undertone: string | null;
  face_shape: string | null;
  concerns: { key: string; label: string; level: string; source: string }[];
};
