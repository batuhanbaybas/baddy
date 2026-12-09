import { describe, expect, it } from "vitest";
import { DEFAULT_EDITOR_FONT_SIZE, isEditorFontSize } from "./editorText";

describe("isEditorFontSize", () => {
  it("accepts the offered sizes only", () => {
    expect(isEditorFontSize(15)).toBe(true);
    expect(isEditorFontSize(14)).toBe(false);
    expect(isEditorFontSize("13")).toBe(false);
  });

  it("offers the default size", () => {
    expect(isEditorFontSize(DEFAULT_EDITOR_FONT_SIZE)).toBe(true);
  });
});
