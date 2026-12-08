/** Whether a user agent string belongs to Apple's platforms (where shortcuts use ⌘ instead of Ctrl). */
export function isApplePlatform(userAgent: string): boolean {
  return /Mac|iPhone|iPad/i.test(userAgent);
}

/** Label of the primary shortcut modifier for display, e.g. in a `⌘ ↵` hint. */
export function primaryModifierLabel(userAgent: string): string {
  return isApplePlatform(userAgent) ? "⌘" : "Ctrl";
}

export type KeyEventLike = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;

/**
 * Whether a key event matches a shortcut in CodeMirror key notation (as used in src/app/shortcuts.ts),
 * e.g. `"Mod-Shift-n"`. `Mod` is ⌘ on Apple platforms and Ctrl elsewhere; modifiers must match exactly.
 */
export function matchesShortcut(shortcut: string, event: KeyEventLike, isApple: boolean): boolean {
  const parts = shortcut.split("-");
  const key = parts.pop()?.toLowerCase();
  if (key === undefined || key === "") return false;
  const modifiers = new Set(parts.map((part) => part.toLowerCase()));
  const wantsMeta = modifiers.has("meta") || (isApple && modifiers.has("mod"));
  const wantsCtrl = modifiers.has("ctrl") || (!isApple && modifiers.has("mod"));
  return (
    event.key.toLowerCase() === key &&
    event.metaKey === wantsMeta &&
    event.ctrlKey === wantsCtrl &&
    event.shiftKey === modifiers.has("shift") &&
    event.altKey === modifiers.has("alt")
  );
}
