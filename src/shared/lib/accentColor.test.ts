import { describe, expect, it } from "vitest";
import { ACCENT_COLORS, DEFAULT_ACCENT_COLOR, accentColorLabel, isAccentColor } from "./accentColor";

describe("isAccentColor", () => {
  it("accepts every known accent color", () => {
    for (const color of ACCENT_COLORS) expect(isAccentColor(color)).toBe(true);
  });

  it("rejects unknown strings and non-string values", () => {
    for (const value of ["indigo", "", "Lavender", 42, null, undefined, {}]) expect(isAccentColor(value)).toBe(false);
  });

  it("has a default that is one of the accent colors", () => {
    expect(ACCENT_COLORS).toContain(DEFAULT_ACCENT_COLOR);
  });
});

describe("accentColorLabel", () => {
  it("capitalizes the color name", () => {
    expect(accentColorLabel("sky")).toBe("Sky");
  });
});
