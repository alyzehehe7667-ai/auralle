"use client";
import { useEffect, useRef, useState } from "react";

/** Smooth scroll-reveal wrapper using only transform and opacity. */
export function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-[transform,opacity] duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/** Animated circular progress ring for scan metrics & routine completion. */
export function RingProgress({ value, label, sub }: { value: number; label: string; sub?: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const r = 30;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const offset = circ - ((mounted ? pct : 0) / 100) * circ;

  return (
    <div className="flex flex-col items-center rounded-2xl bg-cream p-3.5 text-center transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="38" cy="38" r={r} fill="none" stroke="#F6D5E2" strokeWidth="6" />
          <circle
            cx="38"
            cy="38"
            r={r}
            fill="none"
            stroke="#AD456F"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-1000 ease-out"
          />
        </svg>
        <span className="absolute font-display text-xl text-cocoa">{pct}</span>
      </div>
      <p className="mt-1.5 text-xs font-medium text-cocoa">{label}</p>
      {sub && <p className="text-[10px] text-cocoa-soft">{sub}</p>}
    </div>
  );
}

const BURST_ITEMS = [
  { x: "8%", delay: "0ms", color: "#AD456F", sym: "✦" },
  { x: "18%", delay: "90ms", color: "#E8848F", sym: "♡" },
  { x: "29%", delay: "40ms", color: "#F4C95D", sym: "✦" },
  { x: "42%", delay: "130ms", color: "#AD456F", sym: "✿" },
  { x: "55%", delay: "60ms", color: "#E8848F", sym: "✦" },
  { x: "68%", delay: "150ms", color: "#AD456F", sym: "♡" },
  { x: "80%", delay: "30ms", color: "#F4C95D", sym: "✦" },
  { x: "91%", delay: "110ms", color: "#AD456F", sym: "✿" },
];

/** Sparkle & heart celebration burst when daily routine is 100% completed. */
export function CelebrationBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none relative h-8 overflow-visible" aria-hidden>
      {BURST_ITEMS.map((b, i) => (
        <span
          key={i}
          className="animate-confetti absolute bottom-0 text-lg"
          style={{ left: b.x, animationDelay: b.delay, color: b.color }}
        >
          {b.sym}
        </span>
      ))}
    </div>
  );
}
