import { describe, expect, it } from "vitest";
import { isColorSchemePreference, resolveColorScheme } from "./colorScheme";

describe("resolveColorScheme", () => {
  it("follows the system when the preference is system", () => {
    expect(resolveColorScheme("system", true)).toBe("dark");
    expect(resolveColorScheme("system", false)).toBe("light");
  });

  it("ignores the system when a scheme is forced", () => {
    expect(resolveColorScheme("light", true)).toBe("light");
    expect(resolveColorScheme("dark", false)).toBe("dark");
  });
});

describe("isColorSchemePreference", () => {
  it("accepts the three known values only", () => {
    expect(["system", "light", "dark"].every(isColorSchemePreference)).toBe(true);
    expect(isColorSchemePreference("auto")).toBe(false);
    expect(isColorSchemePreference(null)).toBe(false);
  });
});
