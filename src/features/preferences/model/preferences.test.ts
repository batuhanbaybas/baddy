import { describe, expect, it } from "vitest";
import { defaultPreferences, mergePersistedPreferences } from "./preferences";

describe("mergePersistedPreferences", () => {
  it("takes a valid persisted accent color", () => {
    expect(mergePersistedPreferences({ accentColor: "mint" }, defaultPreferences)).toEqual({ accentColor: "mint" });
  });

  it("keeps the current value when the persisted accent color is unknown", () => {
    expect(mergePersistedPreferences({ accentColor: "neon" }, defaultPreferences)).toEqual(defaultPreferences);
  });

  it("ignores persisted data that is not an object", () => {
    for (const persisted of [null, undefined, "mint", 3]) {
      expect(mergePersistedPreferences(persisted, defaultPreferences)).toEqual(defaultPreferences);
    }
  });

  it("keeps non-preference state such as actions untouched", () => {
    const setAccentColor = () => undefined;
    const merged = mergePersistedPreferences({ accentColor: "sky" }, { ...defaultPreferences, setAccentColor });
    expect(merged.setAccentColor).toBe(setAccentColor);
    expect(merged.accentColor).toBe("sky");
  });
});
