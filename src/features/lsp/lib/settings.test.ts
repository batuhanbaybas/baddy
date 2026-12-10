import { describe, expect, it } from "vitest";
import type { LanguageServer, LanguageServerEntry } from "@/shared/types";
import { extensionsLabel, withCustomServer, withEnabled, withoutCustomServer } from "./settings";

function server(id: string, extensions: string[]): LanguageServer {
  return { id, name: id, command: id, args: [], languages: [{ id, extensions }], installHint: null };
}
const entries: LanguageServerEntry[] = [
  { server: server("rust", ["rs"]), builtin: true, enabled: true, installed: true },
  { server: server("go", ["go"]), builtin: true, enabled: false, installed: false },
  { server: server("mine", ["rb"]), builtin: false, enabled: false, installed: true },
];

describe("language server settings", () => {
  it("turns one server on or off without touching the others", () => {
    expect(withEnabled(entries, "go", true).enabled.sort()).toEqual(["go", "rust"]);
    expect(withEnabled(entries, "rust", false).enabled).toEqual([]);
    expect(withEnabled(entries, "rust", true).enabled).toEqual(["rust"]);
  });

  it("adds a server the user wrote, already on, and removes it again", () => {
    const added = withCustomServer(entries, server("fresh", ["lua"]));
    expect(added.enabled).toEqual(["rust", "fresh"]);
    expect(added.custom.map((s) => s.id)).toEqual(["mine", "fresh"]);
    const removed = withoutCustomServer(entries, "mine");
    expect(removed.custom).toEqual([]);
    expect(removed.enabled).toEqual(["rust"]);
  });

  it("lists a server's extensions with dots", () => {
    expect(extensionsLabel(server("ts", ["ts", "tsx"]))).toBe(".ts .tsx");
  });
});
