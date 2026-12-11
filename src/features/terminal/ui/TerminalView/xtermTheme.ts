import type { ITheme } from "@xterm/xterm";

/** Turns any CSS color (the app's tokens are `oklch`) into `rgb(...)`, which is what the terminal understands. */
function resolveColor(host: HTMLElement, token: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  host.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) return value;
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return `rgb(${String(r)}, ${String(g)}, ${String(b)})`;
}

/** The terminal's colors from the app's tokens, so it follows light/dark and the accent color. */
export function terminalTheme(host: HTMLElement): ITheme {
  return {
    background: resolveColor(host, "--card"),
    foreground: resolveColor(host, "--foreground"),
    cursor: resolveColor(host, "--primary"),
    cursorAccent: resolveColor(host, "--card"),
    selectionBackground: resolveColor(host, "--editor-selection"),
  };
}
