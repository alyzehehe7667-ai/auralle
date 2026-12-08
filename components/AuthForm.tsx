"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { useUser } from "./UserProvider";
import { Logo } from "./Logo";
import { Notice } from "./ui";
import { CutePageSticker, FloatingAuraDecor } from "./CuteGraphics";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { setUser } = useUser();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const body = mode === "signup" ? form : { email: form.email, password: form.password };
      const data = await api<{ user: { id: string; email: string; name: string } }>(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
      setUser(data.user);
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : mode === "signup" ? "/profile" : "/my-glow";
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-aura relative min-h-[82vh] overflow-hidden py-12">
      <FloatingAuraDecor />
      <div className="relative z-10 mx-auto w-full max-w-md px-5">
        <div className="mb-4 flex justify-center">
          <div className="scale-75"><CutePageSticker kind="auth" /></div>
        </div>
        <div className="card card-pad animate-msg-in">
          <div className="mb-5 flex justify-center"><Logo size={44} withText={false} /></div>
          <h1 className="text-center text-3xl font-semibold">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
          <p className="mt-2 text-center text-sm text-cocoa-soft">{mode === "signup" ? "Save your scans, routines and looks." : "Log in to continue your glow journey."}</p>
          <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
            {mode === "signup" && (
              <div>
                <label className="label" htmlFor="name">Name</label>
                <input id="name" className="input" autoComplete="name" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input id="password" type="password" className="input" autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={8} maxLength={128}
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              {mode === "signup" && <p className="mt-1.5 text-xs text-cocoa-soft">At least 8 characters, with a letter and a number.</p>}
            </div>
            {error && <Notice tone="error">{error}</Notice>}
            <button className="btn-primary w-full py-3.5" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}</button>
          </form>
          <p className="mt-6 text-center text-sm text-cocoa-soft">
            {mode === "signup" ? <>Already have an account? <Link href="/login" className="font-medium text-rose">Log in</Link></> : <>New to Auralle? <Link href="/signup" className="font-medium text-rose">Create an account</Link></>}
          </p>
        </div>
      </div>
    </div>
  );
}
