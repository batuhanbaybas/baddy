import { describe, expect, it } from "vitest";
import { matchesShortcut, primaryModifierLabel, shortcutKeys } from "./keyboard";

describe("primaryModifierLabel", () => {
  it("uses ⌘ on macOS", () => {
    expect(primaryModifierLabel("Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) AppleWebKit/605.1.15")).toBe("⌘");
  });

  it("uses Ctrl elsewhere", () => {
    expect(primaryModifierLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("Ctrl");
    expect(primaryModifierLabel("Mozilla/5.0 (X11; Linux x86_64)")).toBe("Ctrl");
  });
});

describe("matchesShortcut", () => {
  const press = (
    key: string,
    modifiers: Partial<Record<"metaKey" | "ctrlKey" | "shiftKey" | "altKey", boolean>> = {},
  ) => ({
    key,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    ...modifiers,
  });

  it("maps Mod to ⌘ on Apple platforms and Ctrl elsewhere", () => {
    expect(matchesShortcut("Mod-Shift-n", press("N", { metaKey: true, shiftKey: true }), true)).toBe(true);
    expect(matchesShortcut("Mod-Shift-n", press("N", { ctrlKey: true, shiftKey: true }), false)).toBe(true);
    expect(matchesShortcut("Mod-Shift-n", press("N", { ctrlKey: true, shiftKey: true }), true)).toBe(false);
  });

  it("requires the exact modifiers", () => {
    expect(matchesShortcut("Mod-Shift-n", press("n", { metaKey: true }), true)).toBe(false);
    expect(matchesShortcut("Mod-n", press("n", { metaKey: true, shiftKey: true }), true)).toBe(false);
    expect(matchesShortcut("Mod-n", press("n", { metaKey: true, altKey: true }), true)).toBe(false);
  });

  it("compares keys case-insensitively and rejects other keys", () => {
    expect(matchesShortcut("Mod-n", press("N", { metaKey: true }), true)).toBe(true);
    expect(matchesShortcut("Mod-n", press("m", { metaKey: true }), true)).toBe(false);
  });
});

describe("shortcutKeys", () => {
  it("shows symbols on Apple platforms", () => {
    expect(shortcutKeys("Mod-Shift-n", true)).toEqual(["⌘", "⇧", "N"]);
    expect(shortcutKeys("Shift-Alt-F5", true)).toEqual(["⇧", "⌥", "F5"]);
  });

  it("shows words elsewhere", () => {
    expect(shortcutKeys("Mod-Shift-n", false)).toEqual(["Ctrl", "Shift", "N"]);
    expect(shortcutKeys("Alt-F5", false)).toEqual(["Alt", "F5"]);
  });

  it("shows Enter as an arrow", () => {
    expect(shortcutKeys("Mod-Enter", true)).toEqual(["⌘", "↵"]);
  });
});
