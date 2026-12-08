import Link from "next/link";
import { ArrowIcon, ChatIcon, LockIcon, PaletteIcon, RoutineIcon, ScanIcon, ShelfIcon, ShieldIcon, SparkleIcon } from "@/components/icons";
import { CuteBeautyHero, HeroDreamyDecor } from "@/components/CuteGraphics";
import { Reveal } from "@/components/Motion";

const FEATURES = [
  { href: "/skin-scan", icon: ScanIcon, title: "Skin Scan", body: "Face mapping, skin type, oil & dryness levels and a concern report from a photo plus a short quiz." },
  { href: "/color-studio", icon: PaletteIcon, title: "Color Studio", body: "Your undertone, seasonal palette, foundation shade finder and a live lipstick & blush try-on." },
  { href: "/glow-routine", icon: RoutineIcon, title: "Glow Routine", body: "A morning and night routine built for your skin, with a conflict checker and weather tips." },
  { href: "/beauty-shelf", icon: ShelfIcon, title: "Beauty Shelf", body: "Check what's in a product, find products by concern and budget, and compare side by side." },
  { href: "/ask-auralle", icon: ChatIcon, title: "Ask Auralle", body: "Questions about skincare, makeup or products, answered by your beauty assistant." },
  { href: "/my-glow", icon: SparkleIcon, title: "My Glow", body: "Track progress, keep a skin journal, compare before & after, and save looks you love." },
];

const PALETTE = ["#F7B289", "#D8A1A8", "#C0623F", "#C2185B", "#A9C3DE", "#E8D5C4"];

export default function HomePage() {
  return (
    <>
      {/* HERO */}
      <section className="bg-aura relative overflow-hidden">
        <HeroDreamyDecor />
        <div className="container-page relative z-10 grid items-center gap-10 pb-12 pt-6 lg:grid-cols-[1.1fr_0.9fr] lg:pb-16 lg:pt-10">
          <div>
            <p className="eyebrow animate-fade-up">Find your shade, find your glow</p>
            <h1 className="mt-4 animate-fade-up text-4xl font-semibold leading-[1.06] sm:text-5xl lg:text-6xl">
              Discover Your Skin.
              <br />
              <span className="italic text-rose">Define</span> Your Beauty.
            </h1>
            <p className="mt-5 max-w-xl animate-fade-up text-base leading-relaxed text-cocoa-soft sm:text-lg [animation-delay:120ms]">
              Personal skin and colour insights in under two minutes. The analysis happens on your device, so your photo stays with you.
            </p>
            <div className="mt-7 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:200ms]">
              <span className="relative inline-flex">
                <span className="animate-glow-ring pointer-events-none absolute -inset-1 rounded-full bg-rose/30 blur-md" aria-hidden />
                <Link href="/skin-scan" className="btn-primary relative px-8 py-3.5 text-base">
                  Start Your Skin Scan <ArrowIcon width={18} height={18} />
                </Link>
              </span>
              <Link href="/color-studio" className="btn-ghost px-7 py-3.5 text-base">Explore Color Studio</Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-cocoa-soft">
              <span className="flex items-center gap-2"><LockIcon width={17} height={17} className="text-rose" /> Photos stay on your device</span>
              <span className="flex items-center gap-2"><ShieldIcon width={17} height={17} className="text-rose" /> Never used for AI training</span>
            </div>
          </div>

          {/* Visual: clean scan card */}
          <div className="relative mx-auto w-full max-w-[360px]">
            <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-rose-light blur-3xl" />
            <div className="absolute -bottom-8 -left-8 h-44 w-44 rounded-full bg-beige blur-3xl" />
            <div className="card relative animate-float p-5">
              <div className="relative aspect-[13/16] overflow-hidden rounded-[1.6rem] bg-gradient-to-b from-blush via-[#F8DCD0] to-beige">
                <CuteBeautyHero />
                <span className="animate-bob absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-rose shadow-soft backdrop-blur">Face mapping ✦</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-blush p-3">
                  <p className="text-[11px] uppercase tracking-wider text-cocoa-soft">Skin type</p>
                  <p className="font-display text-lg">Combination</p>
                </div>
                <div className="rounded-2xl bg-cream p-3">
                  <p className="text-[11px] uppercase tracking-wider text-cocoa-soft">Undertone</p>
                  <p className="font-display text-lg">Warm</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-2xl border border-rose-light/60 px-3 py-2.5">
                <span className="text-xs text-cocoa-soft">Your palette</span>
                <span className="flex -space-x-1.5">{PALETTE.map((c) => <span key={c} className="h-5 w-5 rounded-full border-2 border-white" style={{ background: c }} />)}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE TRENDY RIBBON */}
      <div className="overflow-hidden border-y border-rose-light/60 bg-white/85 py-3.5 backdrop-blur">
        <div className="animate-marquee flex items-center gap-8 text-xs font-medium uppercase tracking-[0.2em] text-rose">
          {[
            "✦ Private Browser Skin Scan",
            "♡ Acne & Skin Issue Solutions",
            "✦ 23,000+ International Products",
            "♡ 6,800+ Global Makeup Shades",
            "✦ 24,000+ EU CosIng Ingredients",
            "♡ Pakistani Skincare Brands",
            "✦ Live Virtual Try-On",
            "✦ Private Browser Skin Scan",
            "♡ Acne & Skin Issue Solutions",
            "✦ 23,000+ International Products",
            "♡ 6,800+ Global Makeup Shades",
            "✦ 24,000+ EU CosIng Ingredients",
            "♡ Pakistani Skincare Brands",
            "✦ Live Virtual Try-On",
          ].map((item, idx) => (
            <span key={idx} className="whitespace-nowrap">{item}</span>
          ))}
        </div>
      </div>

      {/* FEATURES */}
      <section className="container-page py-20">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Your beauty, understood</p>
            <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">Everything for your skin and colour, in one place</h2>
          </div>
        </Reveal>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.href} delay={i * 70}>
              <Link href={f.href} className="card group block h-full p-7 transition-transform duration-300 hover:-translate-y-1.5 hover:shadow-glow">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush text-rose transition-transform duration-300 group-hover:scale-110 group-hover:bg-rose group-hover:text-white"><f.icon /></span>
                <h3 className="mt-5 text-2xl">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-cocoa-soft">{f.body}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-rose">Explore <ArrowIcon width={16} height={16} className="transition-transform group-hover:translate-x-1" /></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-white/70 py-20">
        <Reveal className="container-page">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <p className="eyebrow">How it works</p>
              <h2 className="mt-3 text-4xl font-semibold">Three gentle steps to your glow</h2>
              <p className="mt-4 text-cocoa-soft">No signup needed to scan. Create an account when you want to save your progress.</p>
            </div>
            <ol className="grid gap-4 sm:grid-cols-3">
              {[
                ["01", "Scan", "Take a selfie in daylight and answer six quick questions."],
                ["02", "Discover", "See your skin type, concerns, undertone and personal palette."],
                ["03", "Glow", "Follow your routine, check ingredients and track your progress."],
              ].map(([n, t, b]) => (
                <li key={n} className="rounded-3xl bg-cream p-6 transition-transform duration-200 hover:-translate-y-1">
                  <span className="font-display text-3xl text-rose">{n}</span>
                  <h3 className="mt-3 text-xl">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-cocoa-soft">{b}</p>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </section>

      {/* PRIVACY & HONESTY */}
      <section className="container-page py-20">
        <Reveal>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-4xl bg-rose p-9 text-white shadow-glow sm:p-12">
              <ShieldIcon width={34} height={34} />
              <h2 className="mt-5 text-3xl font-semibold text-white sm:text-4xl">Your face, your data</h2>
              <ul className="mt-6 space-y-3 text-sm leading-relaxed text-white/90">
                <li>• Photos are analysed in your browser and are not uploaded.</li>
                <li>• We only store a photo when you give consent and choose to save it.</li>
                <li>• Photos are never used to train AI.</li>
                <li>• Delete your photos or your whole account at any time.</li>
              </ul>
            </div>
            <div className="rounded-4xl bg-beige/50 p-9 sm:p-12">
              <h2 className="text-3xl font-semibold sm:text-4xl">Honest by design</h2>
              <p className="mt-4 text-sm leading-relaxed text-cocoa-soft">
                Every result from a photo is an <strong className="text-cocoa">estimate, not a medical diagnosis</strong>. Lighting, camera quality and skin-tone bias in
                computer vision all affect accuracy, and we show these limits next to your results. If something isn&apos;t working, we tell you instead of guessing.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-cocoa-soft">For persistent or serious skin concerns, please see a dermatologist.</p>
              <Link href="/skin-scan" className="btn-primary mt-7">Start Your Skin Scan <ArrowIcon width={18} height={18} /></Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
