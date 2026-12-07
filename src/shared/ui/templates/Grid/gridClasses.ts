/** Number of columns in the grid system. */
export const GRID_COLUMNS = 12;

/**
 * Container-query breakpoints, measured against the Grid's own width (not the window).
 * Widths come from Tailwind's `--container-*` scale: sm 24rem, md 28rem, lg 32rem, xl 36rem,
 * 2xl 42rem, 3xl 48rem, 4xl 56rem, 5xl 64rem, 6xl 72rem, 7xl 80rem.
 * Keep this list in sync with the `@source inline(...)` line in src/app/styles/global.css.
 */
export const gridBreakpoints = ["sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl"] as const;

export type GridBreakpoint = (typeof gridBreakpoints)[number];

export type ColSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** A fixed span, or a mobile-first map of spans per breakpoint (`base` defaults to the full width). */
export type ResponsiveSpan = ColSpan | ({ base?: ColSpan } & Partial<Record<GridBreakpoint, ColSpan>>);

/** Converts a span definition into Tailwind classes, e.g. `{ base: 12, md: 6 }` → `"col-span-12 @md:col-span-6"`. */
export function colSpanClasses(span: ResponsiveSpan): string {
  if (typeof span === "number") return `col-span-${String(span)}`;

  const classes = [`col-span-${String(span.base ?? GRID_COLUMNS)}`];
  for (const breakpoint of gridBreakpoints) {
    const value = span[breakpoint];
    if (value !== undefined) classes.push(`@${breakpoint}:col-span-${String(value)}`);
  }
  return classes.join(" ");
}

/**
 * A span's share of the full grid width as a CSS percentage, e.g. `3` → `"25%"`.
 * Used where the grid cannot be applied directly (resizable panel sizes) so proportions still come from the 12 columns.
 */
export function spanToPercent(span: ColSpan): `${string}%` {
  return `${String(Math.round((span / GRID_COLUMNS) * 10000) / 100)}%`;
}
