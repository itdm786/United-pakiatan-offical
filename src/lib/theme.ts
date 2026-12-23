export type ThemeMode = "light" | "dark";
export type ColourKey = "base" | "surface" | "accent" | "accent2";

export interface SiteTheme {
  /** "Black" role: dark sections, headings and primary buttons. */
  base: string;
  /** "White" role: page background and cards. */
  surface: string;
  /** Colour 1: primary brand accent. */
  accent: string;
  /** Colour 2: secondary accent for labels, eyebrows and hover. */
  accent2: string;
  /** Mode a first-time visitor sees; visitors can switch with the sun/moon button. */
  defaultMode: ThemeMode;
}

export const DEFAULT_THEME: SiteTheme = {
  base: "#0B0B0B",
  surface: "#FAFAFA",
  accent: "#C53030",
  accent2: "#9B1C1C",
  defaultMode: "light",
};

export interface ThemePreset {
  id: string;
  name: string;
  note: string;
  theme: SiteTheme;
}

/** Black + white with two colours, ready to apply one by one. */
export const THEME_PRESETS: ThemePreset[] = [
  { id: "united-red", name: "United Red", note: "Current identity", theme: DEFAULT_THEME },
  {
    id: "emerald-gold",
    name: "Emerald & Gold",
    note: "Green buttons, amber labels",
    theme: { base: "#0B0B0B", surface: "#FAFAFA", accent: "#047857", accent2: "#B45309", defaultMode: "light" },
  },
  {
    id: "royal-amber",
    name: "Royal Blue & Amber",
    note: "Blue buttons, amber labels",
    theme: { base: "#0B0B0B", surface: "#FAFAFA", accent: "#1D4ED8", accent2: "#B45309", defaultMode: "light" },
  },
  {
    id: "violet-teal",
    name: "Violet & Teal",
    note: "Violet buttons, teal labels",
    theme: { base: "#0B0B0B", surface: "#FAFAFA", accent: "#7C3AED", accent2: "#0F766E", defaultMode: "light" },
  },
  {
    id: "crimson-slate",
    name: "Crimson & Slate",
    note: "Deep red buttons, slate labels",
    theme: { base: "#0B0B0B", surface: "#FAFAFA", accent: "#B91C1C", accent2: "#334155", defaultMode: "light" },
  },
  {
    id: "teal-orange",
    name: "Teal & Orange",
    note: "Teal buttons, orange labels",
    theme: { base: "#0B0B0B", surface: "#FAFAFA", accent: "#0F766E", accent2: "#C2410C", defaultMode: "light" },
  },
  {
    id: "midnight-rose",
    name: "Midnight & Rose",
    note: "Navy base, rose buttons, sky labels",
    theme: { base: "#0F172A", surface: "#F8FAFC", accent: "#E11D48", accent2: "#0284C7", defaultMode: "light" },
  },
];

export interface ThemeTokens {
  text: string;
  ink: string;
  inkDeep: string;
  paper: string;
  paperAlt: string;
  surface: string;
  muted: string;
  hairline: string;
  hairlineStrong: string;
  brand: string;
  brandPaper: string;
  brandInk: string;
  accent2: string;
  accent2Deep: string;
  accent2Light: string;
  onBrand: string;
  onInk: string;
}

export const TOKEN_VARS: Record<keyof ThemeTokens, string> = {
  text: "--c-text",
  ink: "--c-ink",
  inkDeep: "--c-ink-deep",
  paper: "--c-paper",
  paperAlt: "--c-paper-alt",
  surface: "--c-surface",
  muted: "--c-muted",
  hairline: "--c-hairline",
  hairlineStrong: "--c-hairline-strong",
  brand: "--c-brand",
  brandPaper: "--c-brand-paper",
  brandInk: "--c-brand-ink",
  accent2: "--c-accent2",
  accent2Deep: "--c-accent2-deep",
  accent2Light: "--c-accent2-light",
  onBrand: "--c-on-brand",
  onInk: "--c-on-ink",
};

type RGB = [number, number, number];
type HSL = [number, number, number];

const HEX = /^#[0-9a-f]{6}$/i;

export function isHex(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value.trim());
}

export function normalizeHex(value: unknown, fallback: string): string {
  return isHex(value) ? value.trim().toUpperCase() : fallback;
}

export function normalizeTheme(value: unknown): SiteTheme {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {
    base: normalizeHex(raw.base, DEFAULT_THEME.base),
    surface: normalizeHex(raw.surface, DEFAULT_THEME.surface),
    accent: normalizeHex(raw.accent, DEFAULT_THEME.accent),
    accent2: normalizeHex(raw.accent2, DEFAULT_THEME.accent2),
    defaultMode: raw.defaultMode === "dark" ? "dark" : "light",
  };
}

function clamp(n: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, n));
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: RGB): string {
  return (
    "#" +
    [r, g, b]
      .map((c) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function mix(a: string, b: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const w = clamp(weightB);
  return rgbToHex([r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w]);
}

function rgbToHsl([r, g, b]: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb([h, s, l]: HSL): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hp < 1) [r1, g1, b1] = [c, x, 0];
  else if (hp < 2) [r1, g1, b1] = [x, c, 0];
  else if (hp < 3) [r1, g1, b1] = [0, c, x];
  else if (hp < 4) [r1, g1, b1] = [0, x, c];
  else if (hp < 5) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  const m = l - c / 2;
  return [(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255];
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** White or black, whichever reads better on the given background. */
export function readableOn(background: string): string {
  return contrast("#FFFFFF", background) >= contrast("#000000", background)
    ? "#FFFFFF"
    : "#000000";
}

function ensureContrast(
  color: string,
  background: string,
  minimum: number,
  direction: "lighten" | "darken"
): string {
  if (contrast(color, background) >= minimum) return color;
  const [h, s, l] = rgbToHsl(hexToRgb(color));
  const step = direction === "lighten" ? 1 : -1;
  for (let i = 1; i <= 60; i++) {
    const candidate = rgbToHex(hslToRgb([h, s, clamp(l + step * i * 0.0125)]));
    if (contrast(candidate, background) >= minimum) return candidate;
  }
  return direction === "lighten" ? "#FFFFFF" : "#000000";
}

export function deriveTokens(theme: SiteTheme, mode: ThemeMode = "light"): ThemeTokens {
  const { base, surface, accent, accent2 } = theme;

  if (mode === "dark") {
    // Dark mode: the "black" becomes the page, the "white" becomes the text.
    const paper = mix(base, "#000000", 0.2);
    const ink = mix(base, surface, 0.1);
    return {
      text: surface,
      ink,
      inkDeep: mix(base, "#000000", 0.75),
      paper,
      paperAlt: mix(base, surface, 0.045),
      surface: mix(base, surface, 0.085),
      muted: mix(surface, base, 0.38),
      hairline: mix(base, surface, 0.17),
      hairlineStrong: mix(base, surface, 0.28),
      brand: accent,
      brandPaper: ensureContrast(accent, paper, 4.5, "lighten"),
      brandInk: ensureContrast(accent, ink, 3, "lighten"),
      accent2,
      accent2Deep: ensureContrast(accent2, paper, 4.5, "lighten"),
      accent2Light: ensureContrast(accent2, ink, 4.5, "lighten"),
      onBrand: readableOn(accent),
      onInk: readableOn(ink),
    };
  }

  return {
    text: base,
    ink: base,
    inkDeep: mix(base, "#000000", 0.8),
    paper: surface,
    paperAlt: mix(surface, base, 0.035),
    surface: mix(surface, "#FFFFFF", 0.8),
    muted: mix(base, surface, 0.3),
    hairline: mix(surface, base, 0.092),
    hairlineStrong: mix(surface, base, 0.159),
    brand: accent,
    brandPaper: ensureContrast(accent, surface, 4.5, "darken"),
    brandInk: ensureContrast(accent, base, 3, "lighten"),
    accent2,
    accent2Deep: ensureContrast(accent2, surface, 4.5, "darken"),
    accent2Light: ensureContrast(accent2, base, 4.5, "lighten"),
    onBrand: readableOn(accent),
    onInk: readableOn(base),
  };
}

export function tokensToCss(tokens: ThemeTokens): string {
  return (Object.keys(TOKEN_VARS) as Array<keyof ThemeTokens>)
    .map((key) => `${TOKEN_VARS[key]}:${tokens[key]}`)
    .join(";");
}

export function tokensToStyle(tokens: ThemeTokens): Record<string, string> {
  const style: Record<string, string> = {};
  for (const key of Object.keys(TOKEN_VARS) as Array<keyof ThemeTokens>) {
    style[TOKEN_VARS[key]] = tokens[key];
  }
  return style;
}

export function validateTheme(theme: SiteTheme): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  const labels: Record<ColourKey, string> = {
    base: "Black (base)",
    surface: "White (surface)",
    accent: "Colour 1",
    accent2: "Colour 2",
  };
  for (const key of Object.keys(labels) as ColourKey[]) {
    if (!isHex(theme[key])) {
      issues.push(`${labels[key]} must be a six-digit hex colour such as #C53030.`);
    }
  }
  if (issues.length > 0) return { ok: false, issues };

  if (luminance(theme.base) > 0.25) {
    issues.push("Black (base) must stay dark so white text on dark sections remains readable.");
  }
  if (luminance(theme.surface) < 0.6) {
    issues.push("White (surface) must stay light so dark text on the page remains readable.");
  }
  if (contrast(theme.base, theme.surface) < 4.5) {
    issues.push("Black and white need at least 4.5:1 contrast.");
  }
  return { ok: issues.length === 0, issues };
}
