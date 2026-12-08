import Link from "next/link";

/** Uses /public/logo.png — replace that file with the official Auralle logo. */
export function Logo({ size = 36, withText = true, className = "" }: { size?: number; withText?: boolean; className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2.5 ${className}`} aria-label="Auralle home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Auralle logo" width={size} height={size} className="rounded-full object-contain" style={{ width: size, height: size }} />
      {withText && <span className="font-display text-2xl font-semibold tracking-tight text-cocoa">Auralle</span>}
    </Link>
  );
}
