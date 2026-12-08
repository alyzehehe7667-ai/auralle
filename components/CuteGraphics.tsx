// Cute, cartoonised, animated SVG illustrations matching Auralle's brand palette.
// All animations use transform & opacity only so they stay fast and respect prefers-reduced-motion.

export type IllustrationKind = "scan" | "routine" | "color" | "shelf" | "glow" | "profile" | "ask" | "auth";
export type EmptyKind = "ingredients" | "products" | "compare" | "pakistan" | "palette" | "progress" | "journal" | "photos" | "generic";

/** Subtle drifting pastel orbs and delicate sparkles for calm live atmosphere. */
export function FloatingAuraDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="animate-bob-slow absolute -right-16 top-8 h-64 w-64 rounded-full bg-rose-light/45 blur-3xl" />
      <div className="animate-bob absolute -left-20 bottom-4 h-72 w-72 rounded-full bg-beige/50 blur-3xl" />
      <svg className="animate-sparkle absolute left-[6%] top-12 h-5 w-5 text-rose/30" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.2 6.2L20.5 10l-6.3 1.8L12 18l-2.2-6.2L3.5 10l6.3-1.8Z" />
      </svg>
      <svg className="animate-sparkle absolute right-[12%] bottom-10 h-4 w-4 text-rose/25" style={{ animationDelay: "1.4s" }} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.2 6.2L20.5 10l-6.3 1.8L12 18l-2.2-6.2L3.5 10l6.3-1.8Z" />
      </svg>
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
