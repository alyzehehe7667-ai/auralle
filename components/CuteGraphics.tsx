// Cute, cartoonised, animated SVG illustrations matching Auralle's brand palette.
// All animations use transform & opacity only so they stay fast and respect prefers-reduced-motion.

export type IllustrationKind = "scan" | "routine" | "color" | "shelf" | "glow" | "profile" | "ask" | "auth";
export type EmptyKind = "ingredients" | "products" | "compare" | "pakistan" | "palette" | "progress" | "journal" | "photos" | "generic";

// Reusable dreamy SVG motifs shared by HeroDreamyDecor and FloatingAuraDecor
type MotifProps = { className?: string; style?: React.CSSProperties; soft?: boolean };

const Butterfly = ({ className, style, soft }: MotifProps) => (
  <svg viewBox="0 0 36 32" className={className} style={style}>
    <path d="M18 16C13 6 3 6 4 14c1 5 9 6 14 2Z" fill={soft ? "#FCE8EF" : "#F6D5E2"} stroke="#AD456F" strokeWidth="1.2" strokeOpacity="0.52" />
    <path d="M18 16c5-10 15-10 14-2-1 5-9 6-14 2Z" fill={soft ? "#FCE8EF" : "#F6D5E2"} stroke="#AD456F" strokeWidth="1.2" strokeOpacity="0.52" />
    <path d="M18 17c-4 2-10 8-7 11 3 3 7-3 7-11Z" fill={soft ? "#F6D5E2" : "#FCE8EF"} stroke="#AD456F" strokeWidth="1.1" strokeOpacity="0.48" />
    <path d="M18 17c4 2 10 8 7 11-3 3-7-3-7-11Z" fill={soft ? "#F6D5E2" : "#FCE8EF"} stroke="#AD456F" strokeWidth="1.1" strokeOpacity="0.48" />
    <line x1="18" y1="11" x2="18" y2="23" stroke="#49333B" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.42" />
  </svg>
);

const SatinBow = ({ className, style, soft }: MotifProps) => (
  <svg viewBox="0 0 40 28" className={className} style={style}>
    <path d="M20 14C14 5 4 5 6 14c2 6 10 4 14 0Z" fill={soft ? "#FCE8EF" : "#F6D5E2"} stroke="#AD456F" strokeWidth="1.2" strokeOpacity="0.52" />
    <path d="M20 14c6-9 16-9 14 0-2 6-10 4-14 0Z" fill={soft ? "#FCE8EF" : "#F6D5E2"} stroke="#AD456F" strokeWidth="1.2" strokeOpacity="0.52" />
    <path d="M18 15l-5 10M22 15l5 10" stroke="#AD456F" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.42" />
    <circle cx="20" cy="14" r="3" fill="#FFF8F2" stroke="#AD456F" strokeWidth="1.1" strokeOpacity="0.55" />
  </svg>
);

const Flower = ({ className, style, soft }: MotifProps) => (
  <svg viewBox="0 0 32 32" className={className} style={style}>
    {[0, 72, 144, 216, 288].map((deg) => (
      <ellipse key={deg} cx="16" cy="8.5" rx="3.8" ry="5.5" fill={soft ? "#FCE8EF" : "#F6D5E2"} stroke="#AD456F" strokeWidth="0.9" strokeOpacity="0.4" transform={`rotate(${deg} 16 16)`} />
    ))}
    <circle cx="16" cy="16" r="3.3" fill={soft ? "#F6D5E2" : "#FFF8F2"} stroke="#AD456F" strokeWidth="0.9" strokeOpacity="0.45" />
  </svg>
);

const Heart = ({ className, style }: MotifProps) => (
  <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor">
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
  </svg>
);

const Sparkle = ({ className, style }: MotifProps) => (
  <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor">
    <path d="M12 2l2.1 6.1L20 10l-5.9 1.9L12 18l-2.1-6.1L4 10l5.9-1.9Z" />
  </svg>
);

const Pearl = ({ className, style, soft }: MotifProps) => (
  <svg viewBox="0 0 20 20" className={className} style={style}>
    <circle cx="10" cy="10" r="7" fill={soft ? "#FCE8EF" : "#FFF8F2"} stroke="#F6D5E2" strokeWidth="1.5" />
    <circle cx="7.5" cy="7.5" r="2" fill="#FFFFFF" />
  </svg>
);

const Petal = ({ className, style, soft }: MotifProps) => (
  <svg viewBox="0 0 24 24" className={className} style={style}>
    <path d="M12 3c5 4 7 10 3 15-4 4-9 1-9-5 0-5 3-8 6-10Z" fill={soft ? "#FCE8EF" : "#F6D5E2"} stroke={soft ? "#F6D5E2" : undefined} strokeWidth="1" />
  </svg>
);

/** Dreamy floating atmosphere shared across every subpage (PageHeader, Ask, Auth, 404). */
export function FloatingAuraDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
      <div className="animate-bob-slow absolute -right-16 -top-10 h-64 w-64 rounded-full bg-[#FCE8EF]/80 blur-3xl" />
      <div className="animate-bob absolute -left-20 bottom-0 h-72 w-72 rounded-full bg-[#F6D5E2]/50 blur-3xl" style={{ animationDelay: "-2s" }} />
      <Butterfly className="animate-dream-a absolute left-[4%] top-[14%] h-7 w-7 opacity-60" style={{ animationDuration: "8.8s" }} />
      <Butterfly className="animate-dream-b absolute right-[16%] bottom-[16%] hidden h-6 w-6 opacity-55 sm:block" style={{ animationDuration: "10.4s", animationDelay: "-3s" }} soft />
      <SatinBow className="animate-dream-b absolute left-[44%] top-[12%] h-6 w-8 opacity-55" style={{ animationDuration: "9.6s", animationDelay: "-1.5s" }} />
      <Flower className="animate-dream-a absolute bottom-[14%] left-[12%] h-6 w-6 opacity-55" style={{ animationDuration: "9.2s", animationDelay: "-2.4s" }} />
      <Flower className="animate-dream-b absolute right-[6%] top-[20%] hidden h-6 w-6 opacity-50 md:block" style={{ animationDuration: "10.8s", animationDelay: "-4.6s" }} soft />
      <Heart className="animate-dream-c absolute left-[24%] top-[18%] h-4 w-4 text-[#AD456F]/30" style={{ animationDuration: "7.2s", animationDelay: "-1s" }} />
      <Heart className="animate-dream-c absolute right-[28%] bottom-[18%] hidden h-3.5 w-3.5 text-[#AD456F]/30 sm:block" style={{ animationDuration: "8s", animationDelay: "-3.8s" }} />
      <Sparkle className="animate-twinkle absolute left-[62%] top-[18%] h-4 w-4 text-[#AD456F]/40" style={{ animationDuration: "4.8s" }} />
      <Sparkle className="animate-twinkle absolute bottom-[18%] left-[36%] h-4 w-4 text-[#AD456F]/35" style={{ animationDuration: "5.8s", animationDelay: "-2.2s" }} />
      <Pearl className="animate-dream-c absolute left-[34%] top-[10%] h-3.5 w-3.5 opacity-70" style={{ animationDuration: "7.5s", animationDelay: "-0.7s" }} />
      <Pearl className="animate-dream-c absolute right-[22%] top-[14%] h-3.5 w-3.5 opacity-70" style={{ animationDuration: "8.4s", animationDelay: "-2.9s" }} soft />
      <Petal className="animate-dream-a absolute bottom-[12%] right-[10%] h-4 w-4 opacity-55" style={{ animationDuration: "9.4s", animationDelay: "-1.8s" }} />
      <Petal className="animate-dream-b absolute left-[8%] bottom-[34%] hidden h-4 w-4 opacity-50 sm:block" style={{ animationDuration: "10.2s", animationDelay: "-4.2s" }} soft />
    </div>
  );
}

/**
 * Dreamy, delicate, feminine floating background behind the Home hero heading.
 * Rich Pinterest-inspired layer of butterflies, satin bows, flowers, sparkles, hearts, pearls & petals.
 */
export function HeroDreamyDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
      {/* Soft pastel aura clouds */}
      <div className="animate-bob-slow absolute -left-16 -top-12 h-80 w-80 rounded-full bg-[#FCE8EF]/95 blur-3xl" />
      <div className="animate-bob absolute left-[24%] top-[28%] h-72 w-72 rounded-full bg-[#F6D5E2]/60 blur-3xl" style={{ animationDelay: "-2s" }} />
      <div className="animate-bob-slow absolute -bottom-16 left-[4%] h-72 w-72 rounded-full bg-[#F6D5E2]/65 blur-3xl" style={{ animationDelay: "-3.5s" }} />
      <div className="animate-bob absolute left-[46%] top-[4%] h-56 w-56 rounded-full bg-[#FCE8EF]/75 blur-3xl" style={{ animationDelay: "-1.2s" }} />

      {/* Left & center hero dreamy layer behind "Discover Your Skin. Define Your Beauty." */}
      <div className="absolute inset-y-0 left-0 w-full lg:w-[64%]">
        {/* Pink butterflies */}
        <Butterfly className="animate-dream-a absolute left-[4%] top-[7%] h-9 w-9 opacity-75" style={{ animationDuration: "8.4s" }} />
        <Butterfly className="animate-dream-b absolute right-[10%] top-[20%] hidden h-8 w-8 opacity-70 sm:block" style={{ animationDuration: "10.1s", animationDelay: "-2.8s" }} soft />
        <Butterfly className="animate-dream-a absolute left-[34%] top-[16%] hidden h-6 w-6 opacity-60 md:block" style={{ animationDuration: "9.3s", animationDelay: "-4.4s" }} />
        <Butterfly className="animate-dream-b absolute bottom-[16%] left-[26%] h-7 w-7 opacity-65" style={{ animationDuration: "11.2s", animationDelay: "-1.9s" }} soft />
        <Butterfly className="animate-dream-a absolute bottom-[34%] right-[4%] hidden h-6 w-6 opacity-60 lg:block" style={{ animationDuration: "8.9s", animationDelay: "-5.1s" }} />

        {/* Mini satin bows */}
        <SatinBow className="animate-dream-b absolute left-[46%] top-[7%] h-8 w-10 opacity-75" style={{ animationDuration: "9.4s", animationDelay: "-1.5s" }} />
        <SatinBow className="animate-dream-a absolute bottom-[11%] left-[7%] hidden h-7 w-9 opacity-65 sm:block" style={{ animationDuration: "10.8s", animationDelay: "-4s" }} soft />
        <SatinBow className="animate-dream-b absolute left-[16%] top-[34%] hidden h-6 w-8 opacity-55 md:block" style={{ animationDuration: "9.9s", animationDelay: "-2.4s" }} />
        <SatinBow className="animate-dream-a absolute bottom-[24%] right-[14%] hidden h-7 w-9 opacity-65 sm:block" style={{ animationDuration: "11.4s", animationDelay: "-6.2s" }} soft />
        <SatinBow className="animate-dream-b absolute right-[24%] top-[4%] hidden h-6 w-8 opacity-60 lg:block" style={{ animationDuration: "8.7s", animationDelay: "-3.1s" }} />

        {/* Delicate little flowers */}
        <Flower className="animate-dream-a absolute left-[2%] top-[44%] h-8 w-8 opacity-65" style={{ animationDuration: "9.8s", animationDelay: "-3.1s" }} />
        <Flower className="animate-dream-b absolute bottom-[18%] right-[18%] h-7 w-7 opacity-65" style={{ animationDuration: "8.8s", animationDelay: "-5.2s" }} soft />
        <Flower className="animate-dream-a absolute left-[58%] top-[28%] hidden h-6 w-6 opacity-55 sm:block" style={{ animationDuration: "10.5s", animationDelay: "-1.7s" }} />
        <Flower className="animate-dream-b absolute bottom-[6%] left-[38%] hidden h-6 w-6 opacity-60 sm:block" style={{ animationDuration: "9.2s", animationDelay: "-4.1s" }} soft />
        <Flower className="animate-dream-a absolute left-[18%] top-[8%] hidden h-5 w-5 opacity-55 md:block" style={{ animationDuration: "10.9s", animationDelay: "-2.3s" }} />

        {/* Tiny pastel hearts */}
        <Heart className="animate-dream-c absolute left-[24%] top-[10%] h-4 w-4 text-[#AD456F]/38" style={{ animationDuration: "6.8s", animationDelay: "-1.2s" }} />
        <Heart className="animate-dream-c absolute bottom-[28%] right-[8%] hidden h-4 w-4 text-[#AD456F]/35 sm:block" style={{ animationDuration: "7.6s", animationDelay: "-3.6s" }} />
        <Heart className="animate-dream-c absolute left-[52%] top-[42%] hidden h-3.5 w-3.5 text-[#AD456F]/28 md:block" style={{ animationDuration: "8.1s", animationDelay: "-2.1s" }} />
        <Heart className="animate-dream-c absolute bottom-[14%] left-[15%] h-3.5 w-3.5 text-[#AD456F]/32" style={{ animationDuration: "7.3s", animationDelay: "-4.9s" }} />

        {/* Twinkling stars & sparkles */}
        <Sparkle className="animate-twinkle absolute left-[72%] top-[14%] h-5 w-5 text-[#AD456F]/50" style={{ animationDuration: "4.6s" }} />
        <Sparkle className="animate-twinkle absolute left-[12%] top-[22%] h-4 w-4 text-[#AD456F]/45" style={{ animationDuration: "5.4s", animationDelay: "-2.1s" }} />
        <Sparkle className="animate-twinkle absolute bottom-[14%] left-[44%] h-5 w-5 text-[#AD456F]/45" style={{ animationDuration: "6s", animationDelay: "-1.1s" }} />
        <Sparkle className="animate-twinkle absolute right-[6%] top-[52%] hidden h-4 w-4 text-[#AD456F]/40 sm:block" style={{ animationDuration: "5.1s", animationDelay: "-3.4s" }} />
        <Sparkle className="animate-twinkle absolute left-[38%] top-[5%] h-4 w-4 text-[#AD456F]/45" style={{ animationDuration: "4.9s", animationDelay: "-0.6s" }} />
        <Sparkle className="animate-twinkle absolute bottom-[36%] left-[6%] h-4 w-4 text-[#AD456F]/40" style={{ animationDuration: "5.7s", animationDelay: "-2.9s" }} />
        <Sparkle className="animate-twinkle absolute right-[28%] bottom-[8%] hidden h-5 w-5 text-[#AD456F]/42 sm:block" style={{ animationDuration: "5.2s", animationDelay: "-1.7s" }} />

        {/* Floating pearl-like circles */}
        <Pearl className="animate-dream-c absolute left-[31%] top-[6%] h-4 w-4 opacity-80" style={{ animationDuration: "7.4s", animationDelay: "-0.8s" }} />
        <Pearl className="animate-dream-c absolute bottom-[26%] left-[4%] h-3.5 w-3.5 opacity-75" style={{ animationDuration: "8.2s", animationDelay: "-2.7s" }} soft />
        <Pearl className="animate-dream-c absolute bottom-[8%] right-[32%] h-3.5 w-3.5 opacity-80" style={{ animationDuration: "6.9s", animationDelay: "-4.5s" }} />
        <Pearl className="animate-dream-c absolute left-[64%] top-[36%] hidden h-3.5 w-3.5 opacity-75 sm:block" style={{ animationDuration: "7.9s", animationDelay: "-1.6s" }} soft />
        <Pearl className="animate-dream-c absolute left-[9%] top-[62%] hidden h-3.5 w-3.5 opacity-75 sm:block" style={{ animationDuration: "8.6s", animationDelay: "-3.9s" }} />

        {/* Soft pink petals */}
        <Petal className="animate-dream-a absolute bottom-[22%] left-[58%] h-5 w-5 opacity-65" style={{ animationDuration: "9.1s", animationDelay: "-1.9s" }} />
        <Petal className="animate-dream-b absolute bottom-[6%] left-[19%] h-4 w-4 opacity-60" style={{ animationDuration: "10.6s", animationDelay: "-4.8s" }} soft />
        <Petal className="animate-dream-a absolute right-[18%] top-[10%] hidden h-4 w-4 opacity-60 sm:block" style={{ animationDuration: "8.4s", animationDelay: "-3.3s" }} />
        <Petal className="animate-dream-b absolute left-[42%] top-[28%] hidden h-4 w-4 opacity-50 md:block" style={{ animationDuration: "9.7s", animationDelay: "-5.5s" }} soft />
        <Petal className="animate-dream-a absolute bottom-[42%] right-[12%] hidden h-4 w-4 opacity-55 lg:block" style={{ animationDuration: "10.3s", animationDelay: "-2.2s" }} />
      </div>

      {/* Delicate accents gently framing top-right edge near the scan card (stays unobstructed) */}
      <div className="absolute inset-y-0 right-0 hidden w-[38%] lg:block">
        <Butterfly className="animate-dream-b absolute right-[8%] top-[10%] h-7 w-7 opacity-65" style={{ animationDuration: "9.6s", animationDelay: "-1.4s" }} />
        <SatinBow className="animate-dream-a absolute bottom-[12%] right-[6%] h-7 w-9 opacity-65" style={{ animationDuration: "10.4s", animationDelay: "-3.7s" }} soft />
        <Sparkle className="animate-twinkle absolute right-[18%] top-[16%] h-4 w-4 text-[#AD456F]/45" style={{ animationDuration: "4.8s", animationDelay: "-0.9s" }} />
        <Sparkle className="animate-twinkle absolute bottom-[24%] right-[10%] h-4 w-4 text-[#AD456F]/40" style={{ animationDuration: "5.5s", animationDelay: "-2.6s" }} />
        <Flower className="animate-dream-a absolute right-[4%] top-[46%] h-6 w-6 opacity-55" style={{ animationDuration: "9.9s", animationDelay: "-4.1s" }} soft />
        <Pearl className="animate-dream-c absolute right-[14%] bottom-[8%] h-3.5 w-3.5 opacity-75" style={{ animationDuration: "7.7s", animationDelay: "-2.1s" }} />
      </div>
    </div>
  );
}

/** Hero cartoon-chic beauty scene for the Home page scan preview card. */
export function CuteBeautyHero() {
  return (
    <svg viewBox="0 0 260 320" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="heroBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCE8EF" />
          <stop offset="55%" stopColor="#FFF8F2" />
          <stop offset="100%" stopColor="#F6D5E2" />
        </linearGradient>
        <linearGradient id="skinWarm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F6CFB8" />
          <stop offset="100%" stopColor="#EBBAA0" />
        </linearGradient>
        <linearGradient id="serumGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F6D5E2" />
          <stop offset="100%" stopColor="#AD456F" />
        </linearGradient>
      </defs>

      <rect width="260" height="320" fill="url(#heroBg)" />

      {/* Slowly drifting pastel clouds */}
      <g className="animate-cloud">
        <circle cx="42" cy="74" r="18" fill="#FFFFFF" />
        <circle cx="58" cy="70" r="22" fill="#FFFFFF" />
        <circle cx="74" cy="76" r="15" fill="#FFFFFF" />
      </g>
      <g className="animate-cloud" style={{ animationDelay: "2.2s" }}>
        <circle cx="195" cy="92" r="15" fill="#FFFFFF" />
        <circle cx="212" cy="88" r="20" fill="#FFFFFF" />
        <circle cx="226" cy="95" r="13" fill="#FFFFFF" />
      </g>

      {/* Cute cartoon girl character */}
      <g>
        <path d="M62 150c0-54 32-84 68-84s68 30 68 84v44c0 16-14 26-28 24H90c-14 2-28-8-28-24z" fill="#49333B" />
        {/* Hair bow: outer group handles position, inner group animates */}
        <g transform="translate(174 88) rotate(14)">
          <g className="animate-wiggle">
            <path d="M0 0c-12-10-20-6-16 4 4 8 14 4 16-4Z" fill="#AD456F" />
            <path d="M0 0c12-10 20-6 16 4-4 8-14 4-16-4Z" fill="#AD456F" />
            <circle cx="0" cy="0" r="4.5" fill="#F6D5E2" stroke="#AD456F" strokeWidth="1.5" />
          </g>
        </g>

        <rect x="115" y="198" width="30" height="24" rx="10" fill="#EBBAA0" />
        <path d="M68 292c6-48 30-72 62-72s56 24 62 72z" fill="#AD456F" />
        <path d="M98 223c10 14 54 14 64 0" fill="none" stroke="#FCE8EF" strokeWidth="4" strokeLinecap="round" />

        <circle cx="72" cy="152" r="9" fill="#EBBAA0" />
        <circle cx="188" cy="152" r="9" fill="#EBBAA0" />
        <circle cx="72" cy="164" r="3.5" fill="#FFF8F2" stroke="#E8D5C4" />
        <circle cx="188" cy="164" r="3.5" fill="#FFF8F2" stroke="#E8D5C4" />

        <ellipse cx="130" cy="148" rx="56" ry="63" fill="url(#skinWarm)" />
        {/* Soft curtain bangs + subtle shine inside hair */}
        <path d="M72 132c8-40 34-58 58-58s50 18 58 58c-16-24-38-34-58-34s-42 10-58 34Z" fill="#49333B" />
        <path d="M90 92c12-8 26-12 40-12" fill="none" stroke="#7A6168" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />

        <ellipse cx="97" cy="162" rx="13" ry="8" fill="#E87A96" opacity="0.48" />
        <ellipse cx="163" cy="162" rx="13" ry="8" fill="#E87A96" opacity="0.48" />
        <circle cx="94" cy="159" r="2" fill="#FFFFFF" opacity="0.75" />
        <circle cx="160" cy="159" r="2" fill="#FFFFFF" opacity="0.75" />

        <g className="animate-blink">
          <ellipse cx="105" cy="144" rx="7" ry="8.5" fill="#49333B" />
          <circle cx="103" cy="141" r="2.6" fill="#FFFFFF" />
          <circle cx="107" cy="147" r="1.2" fill="#FFFFFF" />
          <path d="M96 138q3-3 5-1" stroke="#49333B" strokeWidth="2" strokeLinecap="round" fill="none" />

          <ellipse cx="155" cy="144" rx="7" ry="8.5" fill="#49333B" />
          <circle cx="153" cy="141" r="2.6" fill="#FFFFFF" />
          <circle cx="157" cy="147" r="1.2" fill="#FFFFFF" />
          <path d="M164 138q-3-3-5-1" stroke="#49333B" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>

        <path d="M95 128q10-5 20-1" stroke="#49333B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M145 127q10-4 20 1" stroke="#49333B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M128 153q2 3 4 0" stroke="#C98D74" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M117 174q13 11 26 0" stroke="#AD456F" strokeWidth="4.2" strokeLinecap="round" fill="none" />
        <path d="M123 177q7 4 14 0" stroke="#F6D5E2" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.9" />
      </g>

      {/* Oval + pulsing landmark dots + GPU-animated scan line */}
      <ellipse cx="130" cy="148" rx="58" ry="66" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.9" />
      {[[130, 102], [97, 160], [163, 160], [130, 152], [130, 194]].map(([x, y], i) => (
        <g key={`${x}-${y}`} className="animate-pulse-dot" style={{ animationDelay: `${i * 320}ms` }}>
          <circle cx={x} cy={y} r="8" fill="#AD456F" fillOpacity="0.2" />
          <circle cx={x} cy={y} r="2.4" fill="#FFFFFF" />
        </g>
      ))}
      <rect x="44" y="72" width="172" height="2.6" rx="1.3" fill="#FFFFFF" className="animate-scan-beam" />

      {/* Floating cute serum bottle (bottom left) */}
      <g transform="translate(22 224)">
        <g className="animate-bob">
          <rect x="6" y="16" width="28" height="36" rx="10" fill="#FFFFFF" stroke="#F6D5E2" strokeWidth="2" />
          <rect x="10" y="26" width="20" height="22" rx="6" fill="url(#serumGrad)" opacity="0.85" />
          <rect x="14" y="6" width="12" height="11" rx="4" fill="#E8D5C4" />
          <path d="M17 0h6l1 7h-8z" fill="#AD456F" />
          <circle cx="16" cy="37" r="1.5" fill="#49333B" />
          <circle cx="24" cy="37" r="1.5" fill="#49333B" />
          <path d="M18 40q2 2.5 4 0" stroke="#49333B" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        </g>
      </g>

      {/* Floating cute lipstick (bottom right) */}
      <g transform="translate(202 220) rotate(10)">
        <g className="animate-wiggle">
          <rect x="6" y="24" width="22" height="30" rx="5" fill="#49333B" />
          <rect x="8" y="16" width="18" height="10" rx="2" fill="#E8D5C4" />
          <path d="M10 16V6c0-4 14-8 14 0v10z" fill="#AD456F" />
          <path d="M13 6v6" stroke="#FCE8EF" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        </g>
      </g>

      {/* Live twinkling & floating sparkles */}
      <g className="animate-bob">
        <path className="animate-sparkle" d="M44 128l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#AD456F" opacity="0.82" />
      </g>
      <g className="animate-bob-slow">
        <path className="animate-sparkle" style={{ animationDelay: "1.1s" }} d="M222 146l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#FFFFFF" stroke="#AD456F" strokeWidth="0.8" />
      </g>
      <g className="animate-bob">
        <path className="animate-sparkle" style={{ animationDelay: "0.6s" }} d="M130 34l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#AD456F" opacity="0.72" />
      </g>
    </svg>
  );
}

/** Cute cartoonised animated signature sticker for section PageHeaders & pages. */
export function CutePageSticker({ kind }: { kind: IllustrationKind }) {
  return (
    <div className="relative flex h-36 w-36 shrink-0 items-center justify-center sm:h-44 sm:w-44" aria-hidden>
      <div className="animate-glow-ring absolute inset-2 rounded-full bg-rose-light/55 blur-xl" />
      <svg viewBox="0 0 160 160" className="relative h-full w-full drop-shadow-sm">
        <circle cx="80" cy="80" r="64" fill="#FFFFFF" stroke="#F6D5E2" strokeWidth="3" />
        <circle cx="80" cy="80" r="56" fill="#FCE8EF" opacity="0.55" />

        {kind === "scan" && (
          <g className="animate-bob">
            <circle cx="80" cy="76" r="36" fill="#FFFFFF" stroke="#AD456F" strokeWidth="3" />
            <circle cx="80" cy="76" r="29" fill="#FFF8F2" />
            <rect x="74" y="111" width="12" height="18" rx="6" fill="#AD456F" />
            <g className="animate-blink">
              <circle cx="69" cy="72" r="3.2" fill="#49333B" />
              <circle cx="91" cy="72" r="3.2" fill="#49333B" />
            </g>
            <ellipse cx="63" cy="80" rx="5" ry="3" fill="#F6D5E2" />
            <ellipse cx="97" cy="80" rx="5" ry="3" fill="#F6D5E2" />
            <path d="M73 82q7 7 14 0" stroke="#AD456F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </g>
        )}

        {kind === "routine" && (
          <g className="animate-bob">
            <circle cx="116" cy="46" r="12" fill="#F4C95D" opacity="0.9" />
            <rect x="48" y="64" width="52" height="58" rx="16" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.8" />
            <rect x="55" y="80" width="38" height="35" rx="10" fill="#F6D5E2" />
            <rect x="64" y="48" width="20" height="17" rx="5" fill="#E8D5C4" stroke="#49333B" strokeWidth="2" />
            <path d="M69 36h10l2 12H67z" fill="#AD456F" />
            <g className="animate-blink">
              <circle cx="66" cy="94" r="2.8" fill="#49333B" />
              <circle cx="82" cy="94" r="2.8" fill="#49333B" />
            </g>
            <path d="M70 101q4 4 8 0" stroke="#AD456F" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}

        {kind === "color" && (
          <g className="animate-wiggle">
            <circle cx="68" cy="84" r="30" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.8" />
            <circle cx="68" cy="84" r="21" fill="#E8848F" />
            <g className="animate-blink">
              <circle cx="61" cy="81" r="2.4" fill="#49333B" />
              <circle cx="75" cy="81" r="2.4" fill="#49333B" />
            </g>
            <path d="M64 88q4 4 8 0" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
            <g transform="translate(96 46) rotate(12)">
              <rect x="0" y="34" width="24" height="34" rx="5" fill="#49333B" />
              <rect x="3" y="24" width="18" height="11" rx="2" fill="#E8D5C4" />
              <path d="M5 24V10c0-5 14-9 14 0v14z" fill="#AD456F" />
            </g>
          </g>
        )}

        {kind === "shelf" && (
          <g className="animate-bob">
            <line x1="36" y1="116" x2="124" y2="116" stroke="#AD456F" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="44" y="76" width="44" height="38" rx="12" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.6" />
            <rect x="48" y="64" width="36" height="13" rx="6" fill="#F6D5E2" stroke="#AD456F" strokeWidth="2.4" />
            <g className="animate-blink">
              <circle cx="59" cy="92" r="2.5" fill="#49333B" />
              <circle cx="73" cy="92" r="2.5" fill="#49333B" />
            </g>
            <path d="M63 98q3 3.5 6 0" stroke="#AD456F" strokeWidth="2" strokeLinecap="round" fill="none" />
            <rect x="94" y="54" width="24" height="60" rx="9" fill="#FCE8EF" stroke="#AD456F" strokeWidth="2.4" />
            <rect x="100" y="42" width="12" height="12" rx="4" fill="#E8D5C4" stroke="#49333B" strokeWidth="2" />
          </g>
        )}

        {kind === "glow" && (
          <g className="animate-bob">
            <path d="M80 34l13 27 30 4-22 21 5 30-26-14-26 14 5-30-22-21 30-4z" fill="#F6D5E2" stroke="#AD456F" strokeWidth="2.8" strokeLinejoin="round" />
            <g className="animate-blink">
              <circle cx="71" cy="76" r="2.8" fill="#49333B" />
              <circle cx="89" cy="76" r="2.8" fill="#49333B" />
            </g>
            <ellipse cx="64" cy="83" rx="4" ry="2.5" fill="#AD456F" opacity="0.35" />
            <ellipse cx="96" cy="83" rx="4" ry="2.5" fill="#AD456F" opacity="0.35" />
            <path d="M75 84q5 5 10 0" stroke="#AD456F" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}

        {kind === "profile" && (
          <g className="animate-bob">
            <path d="M80 116S44 92 44 67a19 19 0 0 1 36-9 19 19 0 0 1 36 9c0 25-36 49-36 49Z" fill="#F6D5E2" stroke="#AD456F" strokeWidth="2.8" />
            <g className="animate-blink">
              <circle cx="69" cy="70" r="2.8" fill="#49333B" />
              <circle cx="91" cy="70" r="2.8" fill="#49333B" />
            </g>
            <path d="M74 79q6 6 12 0" stroke="#AD456F" strokeWidth="2.3" strokeLinecap="round" fill="none" />
          </g>
        )}

        {kind === "ask" && (
          <g className="animate-bob">
            <path d="M44 64c0-14 14-24 36-24s36 10 36 24-14 24-36 24c-6 0-12-1-17-3l-14 8 4-13c-6-4-9-10-9-16Z" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.8" strokeLinejoin="round" />
            <g className="animate-blink">
              <circle cx="67" cy="62" r="2.8" fill="#49333B" />
              <circle cx="93" cy="62" r="2.8" fill="#49333B" />
            </g>
            <ellipse cx="60" cy="69" rx="4.5" ry="2.5" fill="#F6D5E2" />
            <ellipse cx="100" cy="69" rx="4.5" ry="2.5" fill="#F6D5E2" />
            <path d="M74 71q6 5 12 0" stroke="#AD456F" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}

        {kind === "auth" && (
          <g className="animate-bob">
            <rect x="52" y="68" width="56" height="44" rx="14" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.8" />
            <path d="M62 68V56a18 18 0 0 1 36 0v12" fill="none" stroke="#AD456F" strokeWidth="3.2" strokeLinecap="round" />
            <g className="animate-blink">
              <circle cx="70" cy="86" r="2.6" fill="#49333B" />
              <circle cx="90" cy="86" r="2.6" fill="#49333B" />
            </g>
            <path d="M75 94q5 5 10 0" stroke="#AD456F" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}

        <g className="animate-sparkle">
          <path d="M32 42l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#AD456F" />
        </g>
        <g className="animate-sparkle" style={{ animationDelay: "1.2s" }}>
          <path d="M128 118l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#AD456F" />
        </g>
      </svg>
    </div>
  );
}

/** Cute original illustrations for EmptyState cards. */
export function CuteEmptyIllustration({ kind = "generic" }: { kind?: EmptyKind }) {
  return (
    <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-blush/90 shadow-soft" aria-hidden>
      <svg viewBox="0 0 80 80" className="animate-bob h-16 w-16">
        {kind === "ingredients" && (
          <g>
            <circle cx="36" cy="36" r="18" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.5" />
            <line x1="49" y1="49" x2="62" y2="62" stroke="#AD456F" strokeWidth="4" strokeLinecap="round" />
            <circle cx="31" cy="34" r="2" fill="#49333B" />
            <circle cx="41" cy="34" r="2" fill="#49333B" />
            <path d="M33 40q3 3 6 0" stroke="#AD456F" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        )}
        {(kind === "products" || kind === "pakistan") && (
          <g>
            <rect x="22" y="26" width="36" height="34" rx="10" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.4" />
            <path d="M30 26v-5a10 10 0 0 1 20 0v5" fill="none" stroke="#AD456F" strokeWidth="2.4" />
            <circle cx="34" cy="41" r="2" fill="#49333B" />
            <circle cx="46" cy="41" r="2" fill="#49333B" />
            <path d="M37 47q3 3 6 0" stroke="#AD456F" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        )}
        {kind === "compare" && (
          <g>
            <rect x="16" y="26" width="20" height="30" rx="6" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.2" />
            <rect x="44" y="22" width="20" height="34" rx="6" fill="#F6D5E2" stroke="#AD456F" strokeWidth="2.2" />
            <path d="M36 41h8" stroke="#AD456F" strokeWidth="2" strokeDasharray="2 2" />
          </g>
        )}
        {kind === "journal" && (
          <g>
            <rect x="22" y="18" width="36" height="44" rx="8" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.4" />
            <line x1="30" y1="30" x2="50" y2="30" stroke="#F6D5E2" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="30" y1="39" x2="46" y2="39" stroke="#F6D5E2" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M40 48c-4-4-8 0-4 5l4 4 4-4c4-5 0-9-4-5Z" fill="#AD456F" />
          </g>
        )}
        {kind === "photos" && (
          <g>
            <rect x="18" y="24" width="44" height="34" rx="9" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.4" />
            <circle cx="40" cy="41" r="9" fill="#FCE8EF" stroke="#AD456F" strokeWidth="2.2" />
            <circle cx="40" cy="41" r="3" fill="#AD456F" />
          </g>
        )}
        {(kind === "palette" || kind === "progress" || kind === "generic") && (
          <g>
            <path d="M40 16s16 17 16 29a16 16 0 0 1-32 0c0-12 16-29 16-29Z" fill="#FFFFFF" stroke="#AD456F" strokeWidth="2.4" />
            <circle cx="35" cy="44" r="2" fill="#49333B" />
            <circle cx="45" cy="44" r="2" fill="#49333B" />
            <path d="M37 50q3 3 6 0" stroke="#AD456F" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        )}
      </svg>
    </div>
  );
}

/** Sun & Moon cute accents for Morning & Night Glow Routine cards. */
export function SunDecor() {
  return (
    <svg viewBox="0 0 48 48" className="animate-wiggle h-9 w-9 text-rose" aria-hidden>
      <circle cx="24" cy="24" r="10" fill="#F4C95D" stroke="#AD456F" strokeWidth="2" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <line key={deg} x1="24" y1="5" x2="24" y2="10" stroke="#AD456F" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${deg} 24 24)`} />
      ))}
    </svg>
  );
}

export function MoonDecor() {
  return (
    <svg viewBox="0 0 48 48" className="animate-bob h-9 w-9" aria-hidden>
      <path d="M32 30A13 13 0 1 1 19 10a10.5 10.5 0 0 0 13 20Z" fill="#F6D5E2" stroke="#AD456F" strokeWidth="2.2" strokeLinejoin="round" />
      <path className="animate-sparkle" d="M36 12l1.5 3.5 3.5 1.5-3.5 1.5L36 22l-1.5-3.5L31 17l3.5-1.5Z" fill="#AD456F" />
    </svg>
  );
}

/** Cute original 404 illustration: sleepy mirror + spilled blush sparkle. */
export function CuteNotFoundScene() {
  return (
    <div className="mx-auto mb-6 flex h-44 w-44 items-center justify-center" aria-hidden>
      <svg viewBox="0 0 180 180" className="animate-bob h-full w-full">
        <circle cx="90" cy="90" r="76" fill="#FCE8EF" stroke="#F6D5E2" strokeWidth="3" />
        {/* Spilled blush powder dots */}
        <circle cx="42" cy="130" r="8" fill="#E8848F" opacity="0.55" />
        <circle cx="58" cy="140" r="5" fill="#AD456F" opacity="0.35" />
        {/* Cute compact mirror looking puzzled */}
        <circle cx="90" cy="82" r="42" fill="#FFFFFF" stroke="#AD456F" strokeWidth="3" />
        <circle cx="90" cy="82" r="34" fill="#FFF8F2" />
        <rect x="83" y="124" width="14" height="22" rx="7" fill="#AD456F" />
        <path d="M72 78q4-4 8 0M100 78q4-4 8 0" stroke="#49333B" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <ellipse cx="70" cy="88" rx="5.5" ry="3.2" fill="#F6D5E2" />
        <ellipse cx="110" cy="88" rx="5.5" ry="3.2" fill="#F6D5E2" />
        <circle cx="90" cy="94" r="3.5" fill="none" stroke="#AD456F" strokeWidth="2.2" />
        <path className="animate-sparkle" d="M138 42l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#AD456F" />
        <path className="animate-sparkle" style={{ animationDelay: "1s" }} d="M36 52l2.5 5.5 5.5 2.5-5.5 2.5L36 68l-2.5-5.5L28 60l5.5-2.5z" fill="#AD456F" />
      </svg>
    </div>
  );
}
