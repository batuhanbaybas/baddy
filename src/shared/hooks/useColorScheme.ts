import { useEffect, useLayoutEffect, useState } from "react";
import { resolveColorScheme, type ColorSchemePreference } from "@/shared/lib";

const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Puts the scheme to show on `<html data-color-scheme="light|dark">`, which global.css turns into the light or
 * dark tokens. With "system" it follows the operating system live. Call once, at the app root.
 */
export function useColorScheme(preference: ColorSchemePreference): void {
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => window.matchMedia(DARK_QUERY).matches);

  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };
    query.addEventListener("change", onChange);
    return () => {
      query.removeEventListener("change", onChange);
    };
  }, []);

  // Before paint, so a forced scheme never flashes the other one.
  useLayoutEffect(() => {
    document.documentElement.dataset.colorScheme = resolveColorScheme(preference, systemPrefersDark);
  }, [preference, systemPrefersDark]);
}
