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

const APPLE_MODIFIERS: Readonly<Record<string, string>> = { mod: "⌘", meta: "⌘", ctrl: "⌃", shift: "⇧", alt: "⌥" };
const OTHER_MODIFIERS: Readonly<Record<string, string>> = {
  mod: "Ctrl",
  meta: "Win",
  ctrl: "Ctrl",
  shift: "Shift",
  alt: "Alt",
};

/**
 * The keys to show for a shortcut in CodeMirror notation, one entry per key cap: `"Mod-Shift-n"` is
 * `["⌘", "⇧", "N"]` on Apple platforms and `["Ctrl", "Shift", "N"]` elsewhere.
 */
export function shortcutKeys(shortcut: string, isApple: boolean): string[] {
  const parts = shortcut.split("-");
  const key = parts.pop() ?? "";
  const modifiers = isApple ? APPLE_MODIFIERS : OTHER_MODIFIERS;
  const keyLabel = key === "Enter" ? "↵" : key.length === 1 ? key.toUpperCase() : key;
  return [...parts.map((part) => modifiers[part.toLowerCase()] ?? part), keyLabel];
}
