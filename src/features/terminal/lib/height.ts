export const MIN_TERMINAL_HEIGHT = 120;
export const DEFAULT_TERMINAL_HEIGHT = 280;
/** The panel never takes more than this share of the window, so the code above stays in sight. */
const MAX_WINDOW_SHARE = 0.7;

/** A terminal height kept between the minimum and most of the window. */
export function clampTerminalHeight(height: number, windowHeight: number): number {
  const max = Math.max(MIN_TERMINAL_HEIGHT, Math.floor(windowHeight * MAX_WINDOW_SHARE));
  return Math.min(max, Math.max(MIN_TERMINAL_HEIGHT, Math.round(height)));
}
