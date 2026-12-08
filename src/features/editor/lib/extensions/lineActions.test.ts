import { EditorSelection, EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { selectedLines } from "./lineActions";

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
