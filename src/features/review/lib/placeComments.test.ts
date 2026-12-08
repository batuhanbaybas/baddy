import { describe, expect, it } from "vitest";
import type { Comment } from "@/shared/types";
import { createAnchor } from "./anchor";
import { placeComments } from "./placeComments";

const lines = ["a", "b", "c", "d"];

function comment(id: string, filePath: string, line: number, overrides: Partial<Comment> = {}): Comment {
  return {
    id,
    filePath,
    side: "new",
    anchor: createAnchor(lines, line, line),
    body: "Fix this",
    kind: "issue",
    status: "open",
    createdAt: "2026-12-08T00:00:00.000Z",
    ...overrides,
  } as Comment;
}

describe("placeComments", () => {
  it("places this file's open comments and skips other files and resolved ones", () => {
    const result = placeComments(
      [comment("c1", "a.ts", 2), comment("c2", "b.ts", 2), comment("c3", "a.ts", 3, { status: "resolved" })],
      "a.ts",
      lines,
      new Map(),
    );
    expect(result.placed.map(({ comment: { id }, lines: range }) => [id, range])).toEqual([
      ["c1", { startLine: 2, endLine: 2 }],
    ]);
    expect(result.outdated).toEqual([]);
  });

  it("keeps comments whose lines are gone as outdated", () => {
    const result = placeComments([comment("c1", "a.ts", 2)], "a.ts", ["a", "x", "c", "d"], new Map());
    expect(result.placed).toEqual([]);
    expect(result.outdated.map(({ id }) => id)).toEqual(["c1"]);
  });

  it("prefers positions already known in this session", () => {
    const known = new Map([["c1", { startLine: 4, endLine: 4 }]]);
    const result = placeComments([comment("c1", "a.ts", 2)], "a.ts", lines, known);
    expect(result.placed[0]?.lines).toEqual({ startLine: 4, endLine: 4 });
  });
});
