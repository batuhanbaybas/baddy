import { describe, expect, it } from "vitest";
import type { FileChange } from "@/shared/types";
import { commitBlockReason, commitLabel, partitionStaged, pathsOf, pushHint, pushLabel } from "./git";

function change(overrides: Partial<FileChange>): FileChange {
  return {
    path: "a.ts",
    oldPath: null,
    status: "modified",
    additions: 0,
    deletions: 0,
    isBinary: false,
    ...overrides,
  };
}

describe("pathsOf", () => {
  it("includes the old path of a renamed file", () => {
    expect(pathsOf(change({ path: "b.ts" }))).toEqual(["b.ts"]);
    expect(pathsOf(change({ path: "b.ts", oldPath: "a.ts", status: "renamed" }))).toEqual(["b.ts", "a.ts"]);
  });
});

describe("commitBlockReason", () => {
  it("asks for staged files first, then for a message", () => {
    expect(commitBlockReason("fix", 0)).toBe("Stage at least one file to commit it.");
    expect(commitBlockReason("   ", 2)).toBe("Write a commit message.");
    expect(commitBlockReason("fix", 2)).toBeNull();
  });
});

describe("commitLabel", () => {
  it("names the number of files", () => {
    expect(commitLabel(0)).toBe("Commit");
    expect(commitLabel(1)).toBe("Commit 1 file");
    expect(commitLabel(3)).toBe("Commit 3 files");
  });
});

describe("partitionStaged", () => {
  it("separates staged rows from the rest and keeps their order", () => {
    const rows = [
      { id: "a", isStaged: false },
      { id: "b", isStaged: true },
      { id: "c", isStaged: false },
      { id: "d", isStaged: true },
    ];
    const { staged, unstaged } = partitionStaged(rows);
    expect(staged.map((row) => row.id)).toEqual(["b", "d"]);
    expect(unstaged.map((row) => row.id)).toEqual(["a", "c"]);
    expect(partitionStaged([])).toEqual({ staged: [], unstaged: [] });
  });
});

describe("pushLabel", () => {
  it("offers a push only when there is a remote and something to send", () => {
    expect(pushLabel({ hasRemote: false, hasUpstream: false, ahead: 2 })).toBeNull();
    expect(pushLabel({ hasRemote: true, hasUpstream: true, ahead: 0 })).toBeNull();
    expect(pushLabel({ hasRemote: true, hasUpstream: true, ahead: 1 })).toBe("Push 1 commit");
    expect(pushLabel({ hasRemote: true, hasUpstream: true, ahead: 3 })).toBe("Push 3 commits");
    expect(pushLabel({ hasRemote: true, hasUpstream: false, ahead: 3 })).toBe("Publish branch");
  });
});

describe("pushHint", () => {
  it("says what waits, or that the branch is unpublished", () => {
    expect(pushHint({ hasRemote: true, hasUpstream: true, ahead: 1 })).toBe("1 commit is only on your computer.");
    expect(pushHint({ hasRemote: true, hasUpstream: true, ahead: 3 })).toBe("3 commits are only on your computer.");
    expect(pushHint({ hasRemote: true, hasUpstream: false, ahead: 3 })).toMatch(/only on your computer/);
  });
});
