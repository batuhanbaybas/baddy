/** Whether a user agent string belongs to Apple's platforms (where shortcuts use ⌘ instead of Ctrl). */
export function isApplePlatform(userAgent: string): boolean {
  return /Mac|iPhone|iPad/i.test(userAgent);
}

/** Label of the primary shortcut modifier for display, e.g. in a `⌘ ↵` hint. */
export function primaryModifierLabel(userAgent: string): string {
  return isApplePlatform(userAgent) ? "⌘" : "Ctrl";
}
