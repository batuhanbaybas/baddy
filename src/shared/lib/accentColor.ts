/**
 * User-selectable accent ("brand") colors, like Radix Themes' `accentColor`.
 * Each name maps to a hue in src/app/styles/global.css ("Accent color"); keep both lists in sync.
 */
export const ACCENT_COLORS = ["lavender", "lilac", "rose", "peach", "butter", "sage", "mint", "sky"] as const;

export type AccentColor = (typeof ACCENT_COLORS)[number];

export const DEFAULT_ACCENT_COLOR: AccentColor = "lavender";

/** Narrows untrusted input (e.g. a persisted preference) to a known accent color. */
export function isAccentColor(value: unknown): value is AccentColor {
  return typeof value === "string" && (ACCENT_COLORS as readonly string[]).includes(value);
}

/** Human-readable label for an accent color, e.g. `"sky"` → `"Sky"`. */
export function accentColorLabel(color: AccentColor): string {
  return color.charAt(0).toUpperCase() + color.slice(1);
}
