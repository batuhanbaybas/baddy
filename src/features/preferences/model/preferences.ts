import {
  DEFAULT_ACCENT_COLOR,
  DEFAULT_COLOR_SCHEME_PREFERENCE,
  DEFAULT_EDITOR_FONT_SIZE,
  isAccentColor,
  isColorSchemePreference,
  isEditorFontSize,
  type AccentColor,
  type ColorSchemePreference,
  type EditorFontSize,
} from "@/shared/lib";

/** App-wide user preferences. Persisted in localStorage. */
export type Preferences = {
  accentColor: AccentColor;
  colorScheme: ColorSchemePreference;
  editorFontSize: EditorFontSize;
};

export const defaultPreferences: Preferences = {
  accentColor: DEFAULT_ACCENT_COLOR,
  colorScheme: DEFAULT_COLOR_SCHEME_PREFERENCE,
  editorFontSize: DEFAULT_EDITOR_FONT_SIZE,
};

/**
 * Merges untrusted persisted data (localStorage can hold anything, including older shapes) into the
 * current preferences: known, valid fields win; everything else keeps its current value.
 */
export function mergePersistedPreferences<S extends Preferences>(persisted: unknown, current: S): S {
  if (typeof persisted !== "object" || persisted === null) return current;
  const accentColor: unknown = Reflect.get(persisted, "accentColor");
  const colorScheme: unknown = Reflect.get(persisted, "colorScheme");
  const editorFontSize: unknown = Reflect.get(persisted, "editorFontSize");
  return {
    ...current,
    ...(isAccentColor(accentColor) ? { accentColor } : {}),
    ...(isColorSchemePreference(colorScheme) ? { colorScheme } : {}),
    ...(isEditorFontSize(editorFontSize) ? { editorFontSize } : {}),
  };
}
