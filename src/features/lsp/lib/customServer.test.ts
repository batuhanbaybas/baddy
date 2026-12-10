import { describe, expect, it } from "vitest";
import {
  buildCustomServer,
  customServerProblem,
  parseExtensions,
  splitArgs,
  type CustomServerForm,
} from "./customServer";

const form: CustomServerForm = {
  name: "Ruby LSP",
  command: "solargraph",
  args: "stdio",
  languageId: "ruby",
  extensions: "rb, .rake",
};

describe("splitArgs", () => {
  it("splits on spaces and keeps quoted parts together", () => {
    expect(splitArgs("--stdio --log 'my file.log' \"a b\"")).toEqual(["--stdio", "--log", "my file.log", "a b"]);
    expect(splitArgs("   ")).toEqual([]);
  });
});

describe("parseExtensions", () => {
  it("lowercases, strips dots and removes duplicates", () => {
    expect(parseExtensions("RB, .rake  rb")).toEqual(["rb", "rake"]);
  });
});

describe("customServerProblem", () => {
  it("accepts a good form and explains what is missing otherwise", () => {
    expect(customServerProblem(form)).toBeNull();
    expect(customServerProblem({ ...form, name: " " })).toBe("Give the server a name.");
    expect(customServerProblem({ ...form, command: "" })).toBe("Enter the command that starts the server.");
    expect(customServerProblem({ ...form, languageId: "my lang" })).toContain("language id");
    expect(customServerProblem({ ...form, extensions: " , " })).toContain("at least one file extension");
    expect(customServerProblem({ ...form, extensions: "a/b" })).toContain("without dots");
  });
});

describe("buildCustomServer", () => {
  it("builds the server with a slug id that avoids taken ids", () => {
    const server = buildCustomServer(form, ["custom-ruby-lsp"]);
    expect(server).toEqual({
      id: "custom-ruby-lsp-2",
      name: "Ruby LSP",
      command: "solargraph",
      args: ["stdio"],
      languages: [{ id: "ruby", extensions: ["rb", "rake"] }],
      installHint: null,
    });
  });
});
