import { describe, expect, it } from "vitest";
import { createAnchor, lineRangeLabel, resolveAnchor, splitLines } from "./anchor";

const file = ["import a", "", "function f() {", "  return 1;", "}", "", "export { f };"];

describe("createAnchor", () => {
  it("stores the lines and up to two lines of context on each side", () => {
    expect(createAnchor(file, 3, 4)).toEqual({
      startLine: 3,
      endLine: 4,
      lineText: "function f() {\n  return 1;",
      contextBefore: ["import a", ""],
      contextAfter: ["}", ""],
    });
  });

  it("clamps to the document and accepts a reversed range", () => {
    const anchor = createAnchor(file, 9, 7);
    expect(anchor).toMatchObject({ startLine: 7, endLine: 7, lineText: "export { f };", contextAfter: [] });
    expect(createAnchor(file, 1, 1).contextBefore).toEqual([]);
  });
});

describe("resolveAnchor", () => {
  const anchor = createAnchor(file, 4, 4);

  it("keeps the position when the text is unchanged", () => {
    expect(resolveAnchor(file, anchor)).toEqual({ startLine: 4, endLine: 4 });
  });

  it("follows the lines when code is added above", () => {
    const moved = ["// header", "// more", ...file];
    expect(resolveAnchor(moved, anchor)).toEqual({ startLine: 6, endLine: 6 });
  });

  it("prefers the copy whose context still matches", () => {
    const twice = ["function g() {", "  return 1;", "}", ...file];
    expect(resolveAnchor(twice, anchor)).toEqual({ startLine: 7, endLine: 7 });
  });

  it("prefers the nearest copy when context does not decide", () => {
    const lines = ["x", "  return 1;", "y", "z", "w", "v", "  return 1;", "q"];
    expect(resolveAnchor(lines, { ...anchor, contextBefore: [], contextAfter: [] })).toEqual({
      startLine: 2,
      endLine: 2,
    });
  });

  it("returns null when the lines are gone (outdated)", () => {
    const edited = file.map((line) => (line === "  return 1;" ? "  return 2;" : line));
    expect(resolveAnchor(edited, anchor)).toBeNull();
    expect(resolveAnchor(file.slice(0, 2), createAnchor(file, 6, 7))).toBeNull();
  });
});

describe("splitLines", () => {
  it("splits on any line ending", () => {
    expect(splitLines("a\r\nb\nc\rd")).toEqual(["a", "b", "c", "d"]);
    expect(splitLines("")).toEqual([""]);
  });
});

describe("lineRangeLabel", () => {
  it("names one line or a range", () => {
    expect(lineRangeLabel({ startLine: 4, endLine: 4 })).toBe("Line 4");
    expect(lineRangeLabel({ startLine: 4, endLine: 6 })).toBe("Lines 4–6");
  });
});
