import { describe, expect, it } from "vitest";
import {
  matchesShortcut,
  messageBoxKeyAction,
  primaryModifierLabel,
  shortcutKeys,
  type KeyEventLike,
} from "./keyboard";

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

describe("messageBoxKeyAction", () => {
  const key = (k: string, extra: Partial<KeyEventLike & { isComposing: boolean }> = {}) => ({
    key: k,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    isComposing: false,
    ...extra,
  });

  it("sends on Enter", () => {
    expect(messageBoxKeyAction(key("Enter"), false)).toBe("submit");
  });

  it("still sends on ⌘/Ctrl + Enter", () => {
    expect(messageBoxKeyAction(key("Enter", { metaKey: true }), false)).toBe("submit");
    expect(messageBoxKeyAction(key("Enter", { ctrlKey: true }), false)).toBe("submit");
  });

  it("leaves Shift + Enter to the text field for a new line", () => {
    expect(messageBoxKeyAction(key("Enter", { shiftKey: true }), false)).toBe("none");
  });

  it("ignores Enter while an input method is composing", () => {
    expect(messageBoxKeyAction(key("Enter", { isComposing: true }), true)).toBe("none");
  });

  it("cancels on Escape only when the box can be cancelled", () => {
    expect(messageBoxKeyAction(key("Escape"), true)).toBe("cancel");
    expect(messageBoxKeyAction(key("Escape"), false)).toBe("none");
  });

  it("does nothing for other keys", () => {
    expect(messageBoxKeyAction(key("a"), true)).toBe("none");
  });
});
