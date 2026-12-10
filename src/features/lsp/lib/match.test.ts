import { describe, expect, it } from "vitest";
import type { LanguageServerEntry } from "@/shared/types";
import { extensionOf, serverForPath } from "./match";

function entry(id: string, extensions: string[], flags: Partial<LanguageServerEntry> = {}): LanguageServerEntry {
  return {
    server: { id, name: id, command: id, args: [], languages: [{ id: `${id}-lang`, extensions }], installHint: null },
    builtin: true,
    enabled: true,
    installed: true,
    ...flags,
  };
}

describe("extensionOf", () => {
  it("takes the last extension, lowercased, and none for dotfiles or no dot", () => {
    expect(extensionOf("src/App.TSX")).toBe("tsx");
    expect(extensionOf("a.test.ts")).toBe("ts");
    expect(extensionOf(".gitignore")).toBeNull();
    expect(extensionOf("Makefile")).toBeNull();
    expect(extensionOf("dir.d/file")).toBeNull();
  });
});

describe("serverForPath", () => {
  it("finds the server and the language id for the file's extension", () => {
    const entries = [entry("rust", ["rs"]), entry("ts", ["ts", "tsx"])];
    expect(serverForPath(entries, "src/a.tsx")).toEqual({ server: entries[1]?.server, languageId: "ts-lang" });
    expect(serverForPath(entries, "README.md")).toBeNull();
  });

  it("ignores servers that are off or not installed", () => {
    expect(serverForPath([entry("ts", ["ts"], { enabled: false })], "a.ts")).toBeNull();
    expect(serverForPath([entry("ts", ["ts"], { installed: false })], "a.ts")).toBeNull();
  });

  it("prefers a server the user added over a built-in one", () => {
    const entries = [entry("ts", ["ts"]), entry("mine", ["ts"], { builtin: false })];
    expect(serverForPath(entries, "a.ts")?.server.id).toBe("mine");
  });
});
