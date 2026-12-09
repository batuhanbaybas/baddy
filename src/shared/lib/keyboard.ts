/** Whether a user agent string belongs to Apple's platforms (where shortcuts use ⌘ instead of Ctrl). */
export function isApplePlatform(userAgent: string): boolean {
  return /Mac|iPhone|iPad/i.test(userAgent);
}

/** Label of the primary shortcut modifier for display, e.g. in a `⌘ ↵` hint. */
export function primaryModifierLabel(userAgent: string): string {
  return isApplePlatform(userAgent) ? "⌘" : "Ctrl";
}

export type KeyEventLike = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;

export type MessageBoxKeyAction = "submit" | "cancel" | "none";

/**
 * What a key press in a chat-style message box does: Enter sends, Shift + Enter inserts a new line
 * (left to the text field), Escape cancels when the box can be cancelled. Enter while an input method
 * is composing (e.g. confirming a Japanese or Chinese candidate) belongs to the input method, not to us.
 */
export function messageBoxKeyAction(
  event: KeyEventLike & { isComposing: boolean },
  canCancel: boolean,
): MessageBoxKeyAction {
  if (event.isComposing) return "none";
  if (event.key === "Escape") return canCancel ? "cancel" : "none";
  if (event.key === "Enter" && !event.shiftKey) return "submit";
  return "none";
}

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

/**
 * Whether the app draws its own title bar over the window's top edge, so the macOS window buttons
 * (close, minimize, zoom) sit on top of it and the bar must leave room for them. Only in the macOS desktop
 * app (`titleBarStyle: "Overlay"` in `tauri.conf.json`); never in a plain browser.
 */
export function hasWindowButtonsInset(): boolean {
  return "isTauri" in window && isApplePlatform(navigator.userAgent);
}
