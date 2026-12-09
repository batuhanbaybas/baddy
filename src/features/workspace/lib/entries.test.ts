import { describe, expect, it } from "vitest";
import { canMoveInto, joinPath, moveOpenFiles, parentDir, pathAfterMove, validateEntryName } from "./entries";

describe("paths", () => {
  it("splits and joins project-relative paths", () => {
    expect(parentDir("src/app/main.tsx")).toBe("src/app");
    expect(parentDir("README.md")).toBe("");
    expect(joinPath("", "a.ts")).toBe("a.ts");
    expect(joinPath("src", "a.ts")).toBe("src/a.ts");
  });
});

describe("validateEntryName", () => {
  it("accepts a free name and trims it", () => {
    expect(validateEntryName("  index.ts ", ["a.ts"], "file")).toBeNull();
  });

  it("explains why a name cannot be used", () => {
    expect(validateEntryName("  ", [], "file")).toBe("Enter a file name.");
    expect(validateEntryName("", [], "folder")).toBe("Enter a folder name.");
    expect(validateEntryName("..", [], "file")).toBe("That is not a valid name.");
    expect(validateEntryName("a/b", [], "file")).toContain("cannot contain");
    expect(validateEntryName("a.ts", ["a.ts"], "file")).toContain("already exists");
  });
});

describe("canMoveInto", () => {
  it("allows a real move", () => {
    expect(canMoveInto("a/file.txt", "b")).toBe(true);
    expect(canMoveInto("a/file.txt", "")).toBe(true);
  });

  it("refuses no-ops and moving a folder into itself", () => {
    expect(canMoveInto("a/file.txt", "a")).toBe(false);
    expect(canMoveInto("file.txt", "")).toBe(false);
    expect(canMoveInto("a", "a")).toBe(false);
    expect(canMoveInto("a", "a/inner")).toBe(false);
    expect(canMoveInto("a", "ab")).toBe(true);
  });
});

describe("pathAfterMove", () => {
  it("follows a moved entry and everything inside a moved folder", () => {
    expect(pathAfterMove("a/x.ts", "a/x.ts", "b/x.ts")).toBe("b/x.ts");
    expect(pathAfterMove("a/x/y.ts", "a/x", "b/x")).toBe("b/x/y.ts");
    expect(pathAfterMove("a/xy.ts", "a/x", "b/x")).toBe("a/xy.ts");
  });

  it("updates open tabs and keeps the array when nothing changes", () => {
    const tabs = ["a/x.ts", "c.ts"];
    expect(moveOpenFiles(tabs, "a", "b/a")).toEqual(["b/a/x.ts", "c.ts"]);
    expect(moveOpenFiles(tabs, "z", "y")).toBe(tabs);
  });
});
