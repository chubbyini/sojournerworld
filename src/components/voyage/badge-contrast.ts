const DARK_GLYPH = "#17263a";
const LIGHT_GLYPH = "#f8f5ec";
const DARK_GLYPH_LUMINANCE = 0.02;
const LIGHT_GLYPH_LUMINANCE = 0.916;

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Luminance-aware foreground selector matching `pickPinGlyphColor` in
 * `src/lib/cartography/chart-renderer.ts` so Stop accent badges meet AA contrast.
 */
export function pickBadgeGlyphColor(hex: string): "#17263a" | "#f8f5ec" {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return DARK_GLYPH;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum =
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b);
  const contrastDark = (lum + 0.05) / (DARK_GLYPH_LUMINANCE + 0.05);
  const contrastLight = (LIGHT_GLYPH_LUMINANCE + 0.05) / (lum + 0.05);
  return contrastDark >= contrastLight ? DARK_GLYPH : LIGHT_GLYPH;
}
