/** Original reference-site colours, preserved independently of the main brand palette. */
export const PILLAR_COLORS: Record<string, string> = {
  socialism: "#C53030",
  nationalism: "#B45309",
  secularism: "#1D4ED8",
  "national-democracy": "#065F46",
  "national-unity": "#7C3AED",
};

/** Published CMS choices take precedence; validate before using a colour in CSS. */
export function resolvePillarColor(slug: string, savedColor?: string | null): string {
  if (savedColor && /^#[0-9a-f]{6}$/i.test(savedColor.trim())) {
    return savedColor.trim();
  }
  return PILLAR_COLORS[slug] || "#C53030";
}
