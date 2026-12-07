import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AccentColor } from "@/shared/lib";
import { defaultPreferences, mergePersistedPreferences, type Preferences } from "./preferences";

type PreferencesState = Preferences & {
  setAccentColor: (accentColor: AccentColor) => void;
};

const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaultPreferences,
      setAccentColor: (accentColor) => {
        set({ accentColor });
      },
    }),
    {
      name: "baddy:preferences",
      version: 1,
      partialize: ({ accentColor }): Preferences => ({ accentColor }),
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
