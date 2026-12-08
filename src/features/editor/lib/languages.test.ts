import { describe, expect, it } from "vitest";
import { languageIdForPath } from "./languages";

describe("languageIdForPath", () => {
  it("maps extensions, ignoring case and folders", () => {
    expect(languageIdForPath("src/app/main.tsx")).toBe("tsx");
    expect(languageIdForPath("scripts/build.MJS")).toBe("javascript");
    expect(languageIdForPath("src-tauri/src/lib.rs")).toBe("rust");
    expect(languageIdForPath("a.b/readme.md")).toBe("markdown");
  });

  it("falls back to plain text for unknown, missing or dotfile extensions", () => {
    expect(languageIdForPath("Cargo.lock")).toBeNull();
    expect(languageIdForPath("Makefile")).toBeNull();
    expect(languageIdForPath(".gitignore")).toBeNull();
    expect(languageIdForPath("src.d/LICENSE")).toBeNull();
  });
});
