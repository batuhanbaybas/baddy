import { Text } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { changedLines, commentedLines, minimapGutters } from "./minimap";

// Lines start at 0 ("one"), 4 ("two"), 8 ("three"), 14 ("four"); the document is 18 long.
const doc = Text.of(["one", "two", "three", "four"]);

describe("changedLines", () => {
  it("marks every line an added or changed chunk covers", () => {
    expect(changedLines(doc, [{ fromB: 4, toB: 14 }])).toEqual(
      new Map([
        [2, "changed"],
        [3, "changed"],
      ]),
    );
  });

  it("handles a chunk that ends past the end of the document", () => {
    expect(changedLines(doc, [{ fromB: 14, toB: 19 }])).toEqual(new Map([[4, "changed"]]));
  });

  it("marks the line under a deletion as removed", () => {
    expect(changedLines(doc, [{ fromB: 8, toB: 8 }])).toEqual(new Map([[3, "removed"]]));
  });

  it("keeps a line changed when a deletion sits above it too", () => {
    expect(
      changedLines(doc, [
        { fromB: 8, toB: 14 },
        { fromB: 8, toB: 8 },
      ]),
    ).toEqual(new Map([[3, "changed"]]));
  });

  it("marks nothing without chunks", () => {
    expect(changedLines(doc, [])).toEqual(new Map());
  });
});

describe("commentedLines", () => {
  it("collects every line of every range, in either direction", () => {
    expect(
      commentedLines([
        { fromLine: 2, toLine: 3 },
        { fromLine: 6, toLine: 5 },
        { fromLine: 3, toLine: 3 },
      ]),
    ).toEqual(new Set([2, 3, 5, 6]));
  });
});

describe("minimapGutters", () => {
  const colors = { changed: "green", removed: "red", comment: "purple" };

  it("puts the diff in the first column and the comments in the second", () => {
    const changes = new Map([
      [1, "changed" as const],
      [4, "removed" as const],
    ]);
    expect(minimapGutters(changes, new Set([2]), colors)).toEqual([{ 1: "green", 4: "red" }, { 2: "purple" }]);
  });
});
