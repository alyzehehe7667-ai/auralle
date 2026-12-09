"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { useUser } from "./UserProvider";
import { ChatIcon, CloseIcon, HomeIcon, MoreIcon, PaletteIcon, RoutineIcon, ScanIcon, ShelfIcon, SparkleIcon, UserIcon } from "./icons";

export const NAV = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/skin-scan", label: "Skin Scan", icon: ScanIcon },
  { href: "/glow-routine", label: "Glow Routine", icon: RoutineIcon },
  { href: "/color-studio", label: "Color Studio", icon: PaletteIcon },
  { href: "/beauty-shelf", label: "Beauty Shelf", icon: ShelfIcon },
  { href: "/ask-auralle", label: "Ask Auralle", icon: ChatIcon },
  { href: "/my-glow", label: "My Glow", icon: SparkleIcon },
];
const MOBILE_TABS = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/skin-scan", label: "Scan", icon: ScanIcon },
  { href: "/glow-routine", label: "Routine", icon: RoutineIcon },
  { href: "/ask-auralle", label: "Ask Auralle", icon: ChatIcon },
  { href: "/profile", label: "Profile", icon: UserIcon },
];
const MORE = [
  { href: "/color-studio", label: "Color Studio", desc: "Undertone, palette, shades & try-on", icon: PaletteIcon },
  { href: "/beauty-shelf", label: "Beauty Shelf", desc: "Ingredients, products & comparisons", icon: ShelfIcon },
  { href: "/my-glow", label: "My Glow", desc: "Progress, journal & saved looks", icon: SparkleIcon },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

export function Navbar() {
  const path = usePathname();
  const { user } = useUser();
  const [scrolled, setScrolled] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setMoreOpen(false), [path]);

  return (
    <>
      <header className={`sticky top-0 z-40 transition-all duration-300 ${scrolled ? "bg-cream/85 shadow-[0_1px_0_rgba(173,69,111,0.08)] backdrop-blur-xl" : "bg-transparent"}`}>
        <nav className="container-page flex h-16 items-center justify-between lg:h-20" aria-label="Main">
          <Logo size={34} />
          <ul className="hidden items-center gap-1 lg:flex">
            {NAV.slice(1).map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={`rounded-full px-3.5 py-2 text-sm transition ${isActive(path, n.href) ? "bg-blush font-medium text-rose" : "text-cocoa-soft hover:text-rose"}`}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            {(user?.isAdmin || user?.role === "admin") && (
              <Link href="/admin" className={`hidden rounded-full px-3 py-1.5 text-xs font-semibold transition lg:inline-flex ${isActive(path, "/admin") ? "bg-rose text-white" : "bg-blush text-rose hover:bg-rose-light"}`}>
                Admin
              </Link>
            )}
            <Link href={user ? "/profile" : "/login"} aria-label={user ? "My Beauty Profile" : "Log in"}
              className={`hidden h-10 w-10 items-center justify-center rounded-full border transition lg:flex ${isActive(path, "/profile") ? "border-rose bg-rose text-white" : "border-rose-light bg-white text-rose hover:border-rose"}`}>
              {user ? <span className="font-display text-base font-semibold">{user.name.charAt(0).toUpperCase()}</span> : <UserIcon width={18} height={18} />}
            </Link>
            <button onClick={() => setMoreOpen(true)} className="flex items-center gap-1.5 rounded-full border border-rose-light bg-white px-3.5 py-2 text-sm text-cocoa lg:hidden" aria-label="More pages">
              <MoreIcon width={18} height={18} /> More
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile "More" sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="More pages">
          <button className="absolute inset-0 bg-cocoa/30 backdrop-blur-sm" onClick={() => setMoreOpen(false)} aria-label="Close" />
          <div className="absolute inset-x-0 bottom-0 animate-fade-up rounded-t-[2rem] bg-cream p-6 pb-10 shadow-soft">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl">More from Auralle</h2>
              <button onClick={() => setMoreOpen(false)} className="rounded-full bg-white p-2 text-cocoa" aria-label="Close"><CloseIcon width={18} height={18} /></button>
            </div>
            <div className="grid gap-3">
              {MORE.map((m) => (
                <Link key={m.href} href={m.href} className="card flex items-center gap-4 p-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blush text-rose"><m.icon /></span>
                  <span><span className="block font-medium">{m.label}</span><span className="text-xs text-cocoa-soft">{m.desc}</span></span>
                </Link>
              ))}
              {(user?.isAdmin || user?.role === "admin") && (
                <Link href="/admin" className="card flex items-center gap-4 border-rose/40 p-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose text-white font-display text-lg">A</span>
                  <span><span className="block font-medium text-rose">Admin Dashboard</span><span className="text-xs text-cocoa-soft">Manage datasets, products &amp; users</span></span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile bottom tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-rose-light/60 bg-white/95 backdrop-blur-xl lg:hidden" aria-label="Tabs">
        <ul className="mx-auto flex max-w-lg items-stretch justify-around">
          {MOBILE_TABS.map((t) => {
            const on = isActive(path, t.href);
            return (
              <li key={t.href} className="flex-1">
                <Link href={t.href} className={`flex flex-col items-center gap-0.5 py-2.5 text-[10.5px] transition ${on ? "text-rose" : "text-cocoa-soft"}`}>
                  <span className={`flex h-8 w-12 items-center justify-center rounded-full transition ${on ? "bg-blush" : ""}`}><t.icon width={21} height={21} /></span>
                  <span className={on ? "font-semibold" : ""}>{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
