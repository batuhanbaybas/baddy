import { describe, expect, it } from "vitest";
import { primaryModifierLabel } from "./keyboard";

describe("primaryModifierLabel", () => {
  it("uses ⌘ on macOS", () => {
    expect(primaryModifierLabel("Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) AppleWebKit/605.1.15")).toBe("⌘");
  });

  it("uses Ctrl elsewhere", () => {
    expect(primaryModifierLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("Ctrl");
    expect(primaryModifierLabel("Mozilla/5.0 (X11; Linux x86_64)")).toBe("Ctrl");
  });
});
