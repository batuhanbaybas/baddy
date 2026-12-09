import { EditorSelection, EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { lineRangeSelection, selectedLines } from "./lineActions";

const doc = "one\ntwo\nthree\nfour";

function stateWith(anchor: number, head = anchor) {
  return EditorState.create({ doc, selection: EditorSelection.single(anchor, head) });
}

describe("selectedLines", () => {
  it("uses the cursor's line when nothing is selected", () => {
    expect(selectedLines(stateWith(5))).toEqual({ fromLine: 2, toLine: 2 });
  });

  it("covers every line the selection touches, in either direction", () => {
    expect(selectedLines(stateWith(1, 10))).toEqual({ fromLine: 1, toLine: 3 });
    expect(selectedLines(stateWith(10, 1))).toEqual({ fromLine: 1, toLine: 3 });
  });

  it("leaves out a last line the selection only reaches the start of", () => {
    // From "one" through the line break after "two", i.e. whole lines 1–2.
    expect(selectedLines(stateWith(0, 8))).toEqual({ fromLine: 1, toLine: 2 });
  });
});

describe("lineRangeSelection", () => {
  it("covers whole lines from the start of the first to the end of the last", () => {
    const range = lineRangeSelection(stateWith(0), 2, 3).main;
    expect([range.from, range.to]).toEqual([4, 13]);
  });

  it("accepts the lines in either order", () => {
    expect(lineRangeSelection(stateWith(0), 3, 2).main.eq(lineRangeSelection(stateWith(0), 2, 3).main)).toBe(true);
  });

  it("selects just one line when both ends are the same", () => {
    const range = lineRangeSelection(stateWith(0), 4, 4).main;
    expect([range.from, range.to]).toEqual([14, 18]);
  });
});
