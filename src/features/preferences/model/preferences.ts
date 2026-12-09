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

/** How changes against the file's previous version are drawn in the editor. */
export const DIFF_STYLES = ["blocks", "inline"] as const;
export type DiffStyle = (typeof DIFF_STYLES)[number];

export function isDiffStyle(value: unknown): value is DiffStyle {
  return DIFF_STYLES.some((candidate) => candidate === value);
}

/** App-wide user preferences. Persisted in localStorage. */
export type Preferences = {
  accentColor: AccentColor;
  colorScheme: ColorSchemePreference;
  editorFontSize: EditorFontSize;
  diffStyle: DiffStyle;
};

export const defaultPreferences: Preferences = {
  accentColor: DEFAULT_ACCENT_COLOR,
  colorScheme: DEFAULT_COLOR_SCHEME_PREFERENCE,
  editorFontSize: DEFAULT_EDITOR_FONT_SIZE,
  diffStyle: "blocks",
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
  const diffStyle: unknown = Reflect.get(persisted, "diffStyle");
  return {
    ...current,
    ...(isAccentColor(accentColor) ? { accentColor } : {}),
    ...(isColorSchemePreference(colorScheme) ? { colorScheme } : {}),
    ...(isEditorFontSize(editorFontSize) ? { editorFontSize } : {}),
    ...(isDiffStyle(diffStyle) ? { diffStyle } : {}),
  };
}
