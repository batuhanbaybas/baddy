import { describe, expect, it } from "vitest";
import type { LanguageServer, LanguageServerEntry } from "@/shared/types";
import { codeHelpSettings, extensionsLabel, isCodeHelpOn } from "./settings";

function server(id: string, extensions: string[]): LanguageServer {
  return { id, name: id, command: id, args: [], languages: [{ id, extensions }], installHint: null };
}
const entries: LanguageServerEntry[] = [
  { server: server("rust", ["rs"]), builtin: true, enabled: false, installed: true },
  { server: server("go", ["go"]), builtin: true, enabled: false, installed: false },
  { server: server("mine", ["rb"]), builtin: false, enabled: true, installed: true },
];

describe("code help settings", () => {
  it("is on when any server is allowed", () => {
    expect(isCodeHelpOn(entries)).toBe(true);
    expect(isCodeHelpOn(entries.map((entry) => ({ ...entry, enabled: false })))).toBe(false);
  });

  it("turns every built-in server on or off at once and drops custom ones", () => {
    expect(codeHelpSettings(entries, true)).toEqual({ enabled: ["rust", "go"], custom: [] });
    expect(codeHelpSettings(entries, false)).toEqual({ enabled: [], custom: [] });
  });

  it("lists a server's extensions with dots", () => {
    expect(extensionsLabel(server("ts", ["ts", "tsx"]))).toBe(".ts .tsx");
  });
});
