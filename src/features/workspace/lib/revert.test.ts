import { describe, expect, it } from "vitest";
import type { FileChange } from "@/shared/types";
import { describeRevert } from "./revert";

function change(overrides: Partial<FileChange>): FileChange {
  return { path: "a.ts", oldPath: null, status: "modified", additions: 0, deletions: 0, isBinary: false, ...overrides };
}

describe("describeRevert", () => {
  it("says a new file goes to the Trash", () => {
    const { title, consequence } = describeRevert(change({ status: "added" }));
    expect(title).toBe("Remove this new file?");
    expect(consequence).toContain("Trash");
  });

  it("says an edited file is restored and a copy is kept", () => {
    expect(describeRevert(change({})).consequence).toContain(".baddy/reverted");
  });

  it("says a deleted file comes back and names the old path of a rename", () => {
    expect(describeRevert(change({ status: "deleted" })).consequence).toBe("comes back as it was in the last commit.");
    expect(describeRevert(change({ status: "renamed", oldPath: "old.ts", path: "new.ts" })).consequence).toContain(
      "old.ts",
    );
  });
});
