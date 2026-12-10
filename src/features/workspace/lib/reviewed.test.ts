import { describe, expect, it } from "vitest";
import type { FileChange } from "@/shared/types";
import {
  fingerprint,
  markReviewed,
  moveMarks,
  reviewProgress,
  reviewStateOf,
  splitByReview,
  unmarkReviewed,
} from "./reviewed";

function change(overrides: Partial<FileChange>): FileChange {
  return { path: "a.ts", oldPath: null, status: "modified", additions: 3, deletions: 1, isBinary: false, ...overrides };
}

describe("reviewStateOf", () => {
  it("is pending until marked, reviewed while unchanged and updated once the change differs", () => {
    const file = change({});
    expect(reviewStateOf(file, {})).toBe("pending");
    const marks = markReviewed({}, [file]);
    expect(reviewStateOf(file, marks)).toBe("reviewed");
    expect(reviewStateOf(change({ additions: 4 }), marks)).toBe("updated");
    expect(reviewStateOf(change({ status: "deleted" }), marks)).toBe("updated");
  });
});

describe("reviewProgress", () => {
  it("counts only files that are reviewed and unchanged since", () => {
    const files = [change({ path: "a.ts" }), change({ path: "b.ts" }), change({ path: "c.ts" })];
    const marks = { ...markReviewed({}, files.slice(0, 1)), "b.ts": "added:1:0" };
    expect(reviewProgress(files, marks)).toEqual({ reviewed: 1, total: 3 });
    expect(reviewProgress([], {})).toEqual({ reviewed: 0, total: 0 });
  });
});

describe("markReviewed and unmarkReviewed", () => {
  it("adds and removes marks without touching the others", () => {
    const marks = markReviewed({ "z.ts": "added:1:0" }, [change({ path: "a.ts" })]);
    expect(marks).toEqual({ "z.ts": "added:1:0", "a.ts": fingerprint(change({})) });
    expect(unmarkReviewed(marks, ["a.ts"])).toEqual({ "z.ts": "added:1:0" });
    expect(unmarkReviewed(marks, ["nope.ts"])).toBe(marks);
  });
});

describe("moveMarks", () => {
  it("makes a mark follow a renamed file or a moved folder", () => {
    const marks = { "src/a.ts": "m", "src/b/c.ts": "n", "other.ts": "o" };
    expect(moveMarks(marks, "src/a.ts", "src/z.ts")).toEqual({ "src/z.ts": "m", "src/b/c.ts": "n", "other.ts": "o" });
    expect(moveMarks(marks, "src/b", "lib/b")).toEqual({ "src/a.ts": "m", "lib/b/c.ts": "n", "other.ts": "o" });
    expect(moveMarks(marks, "missing.ts", "x.ts")).toBe(marks);
  });
});

describe("splitByReview", () => {
  it("puts pending and updated files in to-do, reviewed ones in done, keeping order", () => {
    const rows = [
      { id: 1, state: "pending" as const },
      { id: 2, state: "reviewed" as const },
      { id: 3, state: "updated" as const },
    ];
    const { todo, done } = splitByReview(rows);
    expect(todo.map((row) => row.id)).toEqual([1, 3]);
    expect(done.map((row) => row.id)).toEqual([2]);
  });
});
