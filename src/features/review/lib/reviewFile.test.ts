import { describe, expect, it } from "vitest";
import type { Comment } from "@/shared/types";
import { mergeLoaded, parseComment, parseReviewFile, toReviewFile } from "./reviewFile";

const anchor = { startLine: 2, endLine: 3, lineText: "a\nb", contextBefore: ["x"], contextAfter: [] };

const issue: Comment = {
  id: "c1",
  filePath: "src/a.ts",
  side: "new",
  anchor,
  body: "why?",
  kind: "question",
  status: "open",
  createdAt: "2026-12-09T10:00:00.000Z",
};

const suggestion: Comment = { ...issue, id: "c2", kind: "suggestion", suggestedCode: "const a = 1;" };

describe("parseComment", () => {
  it("reads back comments of every kind through JSON", () => {
    expect(parseComment(JSON.parse(JSON.stringify(issue)))).toEqual(issue);
    expect(parseComment(JSON.parse(JSON.stringify(suggestion)))).toEqual(suggestion);
  });

  it("rejects a suggestion without code, a bad anchor and unknown values", () => {
    expect(parseComment({ ...issue, kind: "suggestion" })).toBeNull();
    expect(parseComment({ ...issue, anchor: { ...anchor, endLine: 1 } })).toBeNull();
    expect(parseComment({ ...issue, anchor: { ...anchor, startLine: 0 } })).toBeNull();
    expect(parseComment({ ...issue, status: "done" })).toBeNull();
    expect(parseComment({ ...issue, side: "left" })).toBeNull();
    expect(parseComment("nope")).toBeNull();
  });
});

describe("parseReviewFile", () => {
  it("returns the comments and the creation time of a saved review", () => {
    const file = toReviewFile("w1", "/demo", [issue, suggestion], "2026-12-09T09:00:00.000Z");
    expect(parseReviewFile(JSON.parse(JSON.stringify(file)))).toEqual({
      comments: [issue, suggestion],
      createdAt: "2026-12-09T09:00:00.000Z",
    });
  });

  it("keeps the good comments when one entry is damaged", () => {
    const file = toReviewFile("w1", "/demo", [issue], "t");
    const damaged = { ...file, session: { ...file.session, comments: [{ id: 1 }, issue] } };
    expect(parseReviewFile(damaged)?.comments).toEqual([issue]);
  });

  it("returns null for a missing or foreign file", () => {
    expect(parseReviewFile(null)).toBeNull();
    expect(parseReviewFile({ version: 2, session: {} })).toBeNull();
    expect(parseReviewFile({ version: 1, session: { comments: "x" } })).toBeNull();
  });
});

describe("toReviewFile", () => {
  it("names the workspace as the session and records the project root", () => {
    const file = toReviewFile("w1", "/demo", [issue], "t");
    expect(file).toEqual({
      version: 1,
      session: { id: "w1", workspaceRoot: "/demo", baseRef: "HEAD", createdAt: "t", comments: [issue] },
    });
  });
});

describe("mergeLoaded", () => {
  it("puts saved comments first and prefers the in-memory copy of a shared id", () => {
    const edited = { ...issue, body: "edited" };
    expect(mergeLoaded([issue, suggestion], [edited])).toEqual([suggestion, edited]);
  });
});
