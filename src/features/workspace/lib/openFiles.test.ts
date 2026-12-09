import { describe, expect, it } from "vitest";
import { closeFile, openFile, tabLabels } from "./openFiles";

describe("openFile", () => {
  it("appends a new file", () => {
    expect(openFile(["a.ts"], "b.ts")).toEqual(["a.ts", "b.ts"]);
  });

  it("keeps the same array when the file is already open", () => {
    const paths = ["a.ts", "b.ts"];
    expect(openFile(paths, "a.ts")).toBe(paths);
  });
});

describe("closeFile", () => {
  it("moves to the right neighbour", () => {
    expect(closeFile(["a", "b", "c"], "b")).toEqual({ paths: ["a", "c"], next: "c" });
  });

  it("moves to the left neighbour when the last tab closes", () => {
    expect(closeFile(["a", "b", "c"], "c")).toEqual({ paths: ["a", "b"], next: "b" });
  });

  it("has no next tab when the only one closes", () => {
    expect(closeFile(["a"], "a")).toEqual({ paths: [], next: null });
  });

  it("leaves the list alone for a file that is not open", () => {
    const paths = ["a", "b"];
    expect(closeFile(paths, "x").paths).toBe(paths);
  });
});

describe("tabLabels", () => {
  it("uses the file name when it is unique", () => {
    expect(tabLabels(["src/a.ts", "docs/b.md"]).map((tab) => tab.label)).toEqual(["a.ts", "b.md"]);
  });

  it("adds parent folders only for clashing names", () => {
    expect(tabLabels(["src/a/index.ts", "src/b/index.ts", "main.ts"]).map((tab) => tab.label)).toEqual([
      "a/index.ts",
      "b/index.ts",
      "main.ts",
    ]);
  });

  it("goes as deep as needed", () => {
    expect(tabLabels(["x/a/i.ts", "y/a/i.ts"]).map((tab) => tab.label)).toEqual(["x/a/i.ts", "y/a/i.ts"]);
  });
});
