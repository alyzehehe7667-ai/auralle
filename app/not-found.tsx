import Link from "next/link";
import { CuteNotFoundScene, FloatingAuraDecor } from "@/components/CuteGraphics";

export default function NotFound() {
  return (
    <div className="bg-aura relative overflow-hidden py-20 text-center">
      <FloatingAuraDecor />
      <div className="container-page relative z-10">
        <CuteNotFoundScene />
        <p className="eyebrow">404</p>
        <h1 className="mt-3 text-5xl font-semibold">This page lost its glow</h1>
        <p className="mx-auto mt-3 max-w-md text-cocoa-soft">Oops — looks like this page slipped out of your beauty bag. Let&apos;s get you back to your routine.</p>
        <Link href="/" className="btn-primary mt-8">Back home ✦</Link>
      </div>
    </div>
  );
}
