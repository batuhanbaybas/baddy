/** Text sizes for code in the editor and diffs, in pixels, with the plain names the Settings page shows. */
export const EDITOR_FONT_SIZES = [
  { px: 12, name: "Small" },
  { px: 13, name: "Default" },
  { px: 15, name: "Large" },
  { px: 17, name: "Extra large" },
] as const;

export type EditorFontSize = (typeof EDITOR_FONT_SIZES)[number]["px"];

export const DEFAULT_EDITOR_FONT_SIZE: EditorFontSize = 13;

export function isEditorFontSize(value: unknown): value is EditorFontSize {
  return EDITOR_FONT_SIZES.some((size) => size.px === value);
}
