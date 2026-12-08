// Colour science helpers shared by the browser analysis and the API.

export type Lab = { L: number; a: number; b: number };

export function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number) {
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
}

const lin = (v: number) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

export function rgbToLab(r: number, g: number, b: number): Lab {
  const R = lin(r), G = lin(g), B = lin(b);
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return { L: 116 * f(Y) - 16, a: 500 * (f(X) - f(Y)), b: 200 * (f(Y) - f(Z)) };
}

export function hexToLab(hex: string): Lab | null {
  const rgb = hexToRgb(hex);
  return rgb ? rgbToLab(...rgb) : null;
}

/** CIE76 colour difference — good enough for nearest-shade matching. */
export function deltaE(x: Lab, y: Lab) {
  return Math.sqrt((x.L - y.L) ** 2 + (x.a - y.a) ** 2 + (x.b - y.b) ** 2);
}

/**
 * Individual Typology Angle (ITA°), a dermatology-research measure of
 * constitutive skin colour: ITA = atan((L* − 50) / b*) × 180/π.
 */
export function ita(lab: Lab) {
  return (Math.atan2(lab.L - 50, lab.b) * 180) / Math.PI;
}

export function itaCategory(angle: number) {
  if (angle > 55) return "Very light";
  if (angle > 41) return "Light";
  if (angle > 28) return "Intermediate";
  if (angle > 10) return "Tan";
  if (angle > -30) return "Brown";
  return "Deep";
}

/** Hue angle of the skin in the a-b plane (higher = more yellow). */
export function hueAngle(lab: Lab) {
  return (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
}

export type Undertone = "warm" | "cool" | "neutral" | "olive";

/** Photo-based undertone estimate. Combined with the quiz in Color Studio. */
export function undertoneFromLab(lab: Lab): Undertone {
  const h = hueAngle(lab);
  if (h >= 62 && lab.a < 10) return "olive";
  if (h >= 56) return "warm";
  if (h <= 46) return "cool";
  return "neutral";
}

export function textOn(hex: string) {
  const rgb = hexToRgb(hex);
  if (!rgb) return "#49333B";
  const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  return lum > 150 ? "#49333B" : "#FFFFFF";
}
