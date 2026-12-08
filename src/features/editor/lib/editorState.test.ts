import { describe, expect, it } from "vitest";
import { createEditorState, documentText, lineSeparatorFor } from "./editorState";

describe("lineSeparatorFor", () => {
  it("keeps CRLF files as CRLF and everything else as LF", () => {
    expect(lineSeparatorFor("a\r\nb\r\n")).toBe("\r\n");
    expect(lineSeparatorFor("a\nb\n")).toBe("\n");
    expect(lineSeparatorFor("")).toBe("\n");
  });
});

describe("createEditorState", () => {
  it("gives back the text with its original line endings", () => {
    expect(documentText(createEditorState("a\r\nb\r\n"))).toBe("a\r\nb\r\n");
    expect(documentText(createEditorState("a\nb\n"))).toBe("a\nb\n");
  });
});
