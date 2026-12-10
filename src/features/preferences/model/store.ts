import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AccentColor, ColorSchemePreference, EditorFontSize } from "@/shared/lib";
import { defaultPreferences, mergePersistedPreferences, type Preferences } from "./preferences";

type PreferencesState = Preferences & {
  setAccentColor: (accentColor: AccentColor) => void;
  setColorScheme: (colorScheme: ColorSchemePreference) => void;
  setEditorFontSize: (editorFontSize: EditorFontSize) => void;
};

const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setAccentColor: (accentColor) => {
        set({ accentColor });
      },
      setColorScheme: (colorScheme) => {
        set({ colorScheme });
      },
      setEditorFontSize: (editorFontSize) => {
        set({ editorFontSize });
      },
    }),
    {
      name: "baddy:preferences",
      version: 1,
      partialize: ({ accentColor, colorScheme, editorFontSize }): Preferences => ({
        accentColor,
        colorScheme,
        editorFontSize,
      }),
      merge: mergePersistedPreferences,
    },
  ),
);

export function useAccentColor(): AccentColor {
  return usePreferencesStore((state) => state.accentColor);
}

export function useSetAccentColor(): (accentColor: AccentColor) => void {
  return usePreferencesStore((state) => state.setAccentColor);
}

export function useColorSchemePreference(): ColorSchemePreference {
  return usePreferencesStore((state) => state.colorScheme);
}

export function useSetColorScheme(): (colorScheme: ColorSchemePreference) => void {
  return usePreferencesStore((state) => state.setColorScheme);
}

export function useEditorFontSize(): EditorFontSize {
  return usePreferencesStore((state) => state.editorFontSize);
}

export function useSetEditorFontSize(): (editorFontSize: EditorFontSize) => void {
  return usePreferencesStore((state) => state.setEditorFontSize);
}
