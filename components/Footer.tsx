import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-rose-light/60 bg-white/60 pb-28 pt-14 lg:pb-14">
      <div className="container-page grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo size={40} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-cocoa-soft">Find your shade, find your glow. Skin and colour insights that run privately in your browser.</p>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-xs font-semibold uppercase tracking-widest text-rose">Discover</h3>
          <ul className="space-y-2 text-sm text-cocoa-soft">
            <li><Link href="/skin-scan" className="hover:text-rose">Skin Scan</Link></li>
            <li><Link href="/color-studio" className="hover:text-rose">Color Studio</Link></li>
            <li><Link href="/glow-routine" className="hover:text-rose">Glow Routine</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-xs font-semibold uppercase tracking-widest text-rose">Explore</h3>
          <ul className="space-y-2 text-sm text-cocoa-soft">
            <li><Link href="/beauty-shelf" className="hover:text-rose">Beauty Shelf</Link></li>
            <li><Link href="/ask-auralle" className="hover:text-rose">Ask Auralle</Link></li>
            <li><Link href="/my-glow" className="hover:text-rose">My Glow</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-xs font-semibold uppercase tracking-widest text-rose">Your privacy</h3>
          <ul className="space-y-2 text-sm text-cocoa-soft">
            <li>Photos analysed on your device</li>
            <li>Never used for AI training</li>
            <li><Link href="/profile" className="hover:text-rose">Delete photos or account</Link></li>
          </ul>
        </div>
      </div>
      <div className="container-page mt-10 flex flex-col gap-2 border-t border-rose-light/40 pt-6 text-xs text-cocoa-soft sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} Auralle. All results are estimates, not medical diagnoses.</p>
        <p>For persistent or serious skin concerns, please see a dermatologist.</p>
      </div>
    </footer>
  );
}
