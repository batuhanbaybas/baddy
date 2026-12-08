import { describe, expect, it } from "vitest";
import type { FileChange } from "@/shared/types";
import { changeTotals, describeChange, splitPath } from "./changes";

function change(overrides: Partial<FileChange>): FileChange {
  return { path: "a.ts", oldPath: null, status: "modified", additions: 0, deletions: 0, isBinary: false, ...overrides };
}

describe("splitPath", () => {
  it("separates the file name from its folder", () => {
    expect(splitPath("src/app/main.tsx")).toEqual({ name: "main.tsx", folder: "src/app" });
    expect(splitPath("README.md")).toEqual({ name: "README.md", folder: "" });
  });
});

describe("changeTotals", () => {
  it("adds up files and lines", () => {
    expect(changeTotals([change({ additions: 3, deletions: 1 }), change({ additions: 2 })])).toEqual({
      files: 2,
      additions: 5,
      deletions: 1,
    });
    expect(changeTotals([])).toEqual({ files: 0, additions: 0, deletions: 0 });
  });
});

describe("describeChange", () => {
  it("names the change in plain words", () => {
    expect(describeChange(change({ status: "added", additions: 4 }))).toBe("Added, 4 added and 0 removed lines");
    expect(describeChange(change({ status: "renamed", oldPath: "old.ts", additions: 1, deletions: 1 }))).toBe(
      "Renamed from old.ts, 1 added and 1 removed lines",
    );
    expect(describeChange(change({ status: "deleted", isBinary: true }))).toBe("Deleted, binary file");
  });
});
