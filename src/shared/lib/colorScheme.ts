/** How the app picks light or dark: follow the operating system, or force one. */
export const COLOR_SCHEME_PREFERENCES = ["system", "light", "dark"] as const;

export type ColorSchemePreference = (typeof COLOR_SCHEME_PREFERENCES)[number];

/** What is actually shown. */
export type ColorScheme = "light" | "dark";

export const DEFAULT_COLOR_SCHEME_PREFERENCE: ColorSchemePreference = "system";

export function isColorSchemePreference(value: unknown): value is ColorSchemePreference {
  return COLOR_SCHEME_PREFERENCES.some((candidate) => candidate === value);
}

/** The scheme to show: the forced one, or the operating system's when the preference is "system". */
export function resolveColorScheme(preference: ColorSchemePreference, systemPrefersDark: boolean): ColorScheme {
  if (preference === "system") return systemPrefersDark ? "dark" : "light";
  return preference;
}
