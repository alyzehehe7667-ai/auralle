import Link from "next/link";
import { AlertIcon, InfoIcon } from "./icons";
import { AI_LABEL } from "@/lib/beauty-data";
import { CuteEmptyIllustration, CutePageSticker, FloatingAuraDecor, type EmptyKind, type IllustrationKind } from "./CuteGraphics";

export function PageHeader({ eyebrow, title, subtitle, illustration, children }: { eyebrow: string; title: string; subtitle?: string; illustration?: IllustrationKind; children?: React.ReactNode }) {
  return (
    <section className="bg-aura relative overflow-hidden">
      <FloatingAuraDecor />
      <div className="container-page relative z-10 flex flex-col items-start justify-between gap-6 pb-10 pt-8 sm:flex-row sm:items-center sm:pb-14 sm:pt-12">
        <div>
          <p className="eyebrow animate-fade-up">{eyebrow}</p>
          <h1 className="mt-3 max-w-3xl animate-fade-up text-4xl font-semibold leading-tight sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-4 max-w-2xl animate-fade-up text-base leading-relaxed text-cocoa-soft">{subtitle}</p>}
          {children && <div className="mt-6">{children}</div>}
        </div>
        {illustration && <div className="self-center sm:self-auto"><CutePageSticker kind={illustration} /></div>}
      </div>
    </section>
  );
}

export function EstimateBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-beige/60 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-cocoa ${className}`}>
      <InfoIcon width={13} height={13} /> {AI_LABEL}
    </span>
  );
}

export function EmptyState({ title, body, action, kind = "generic" }: { title: string; body: string; action?: { href: string; label: string }; kind?: EmptyKind }) {
  return (
    <div className="rounded-3xl border border-dashed border-rose-light bg-white/70 px-6 py-12 text-center shadow-soft">
      <CuteEmptyIllustration kind={kind} />
      <h3 className="text-xl">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-cocoa-soft">{body}</p>
      {action && <Link href={action.href} className="btn-soft mt-5">{action.label}</Link>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error"; children: React.ReactNode }) {
  const styles = {
    info: "bg-blush/70 text-cocoa border-rose-light",
    warn: "bg-[#FFF3E6] text-[#7A4B1F] border-[#F2D3B3]",
    error: "bg-[#FDECEC] text-[#8A2E2E] border-[#F3C9C9]",
  }[tone];
  return (
    <div className={`flex gap-3 rounded-2xl border px-4 py-3 text-sm leading-relaxed ${styles}`} role={tone === "error" ? "alert" : "note"}>
      <span className="mt-0.5 shrink-0">{tone === "info" ? <InfoIcon width={18} height={18} /> : <AlertIcon width={18} height={18} />}</span>
      <div>{children}</div>
    </div>
  );
}

export function Meter({ label, value, hint }: { label: string; value: number; hint?: string }) {
  const ratio = Math.max(0, Math.min(100, value)) / 100;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-cocoa-soft">{value}/100</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-blush">
        <div
          className="h-full w-full origin-left rounded-full bg-gradient-to-r from-rose-light to-rose transition-transform duration-700 ease-out"
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>
      {hint && <p className="mt-1 text-xs text-cocoa-soft">{hint}</p>}
    </div>
  );
}

export function SwatchDot({ hex, name, size = 44, active, onClick }: { hex: string; name: string; size?: number; active?: boolean; onClick?: () => void }) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp onClick={onClick} className="group flex flex-col items-center gap-1.5 text-center" title={`${name} ${hex}`} type={onClick ? "button" : undefined}>
      <span className={`block rounded-full border-2 shadow-soft transition-transform duration-200 ${active ? "scale-110 border-rose ring-4 ring-rose-light" : "border-white group-hover:scale-110 group-hover:-translate-y-0.5"}`} style={{ width: size, height: size, background: hex }} />
      <span className="max-w-[5.5rem] text-[11px] leading-tight text-cocoa-soft">{name}</span>
    </Comp>
  );
}

export function LoginPrompt({ what }: { what: string }) {
  return (
    <div className="card card-pad text-center">
      <h3 className="text-2xl">Log in to {what}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-cocoa-soft">Create a free account to keep your results, routines and looks in one place.</p>
      <div className="mt-5 flex justify-center gap-3">
        <Link href="/signup" className="btn-primary">Create account</Link>
        <Link href="/login" className="btn-ghost">Log in</Link>
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { v: T; label: string }[] }) {
  return (
    <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist">
      {items.map((i) => (
        <button key={i.v} role="tab" aria-selected={value === i.v} onClick={() => onChange(i.v)} className={value === i.v ? "tab-on" : "tab-off"}>
          {i.label}
        </button>
      ))}
    </div>
  );
}
