import { DEFAULT_ACCENT_COLOR, isAccentColor, type AccentColor } from "@/shared/lib";

/** App-wide user preferences (appearance for now). Persisted in localStorage. */
export type Preferences = {
  accentColor: AccentColor;
};

export const defaultPreferences: Preferences = {
  accentColor: DEFAULT_ACCENT_COLOR,
};

/**
 * Merges untrusted persisted data (localStorage can hold anything, including older shapes) into the
 * current preferences: known, valid fields win; everything else keeps its current value.
 */
export function mergePersistedPreferences<S extends Preferences>(persisted: unknown, current: S): S {
  if (typeof persisted !== "object" || persisted === null) return current;
  const accentColor: unknown = Reflect.get(persisted, "accentColor");
  return isAccentColor(accentColor) ? { ...current, accentColor } : current;
}
