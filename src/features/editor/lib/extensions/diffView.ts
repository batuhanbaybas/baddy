import { goToNextChunk, goToPreviousChunk, unifiedMergeView } from "@codemirror/merge";
import { Compartment, Prec, type Extension } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";

/** Holds the diff against the file's previous version; empty when there is nothing to compare with. */
export const diffCompartment = new Compartment();

export type DiffKeys = {
  /** Keys (CodeMirror notation) that move the cursor to the next / previous change. */
  next: string;
  previous: string;
};

// Colors come from the `--diff-*` tokens (light/dark). Lines also get a "+" / "−" in the gutter,
// so color is never the only signal. Selectors start with `&.cm-merge-b` (the class the unified view
// sets) and are as specific as @codemirror/merge's base theme, whose `&light` / `&dark` rules would
// otherwise win over ours.
const diffTheme = EditorView.theme({
  "&.cm-merge-b .cm-changedLine, &.cm-merge-b .cm-inlineChangedLine": { backgroundColor: "var(--diff-added)" },
  "&.cm-merge-b .cm-line .cm-changedText": { background: "var(--diff-added-emphasis)" },
  "&.cm-merge-b .cm-deletedChunk": {
    backgroundColor: "var(--diff-removed)",
    color: "var(--editor-foreground)",
    paddingLeft: "0",
  },
  "&.cm-merge-b .cm-deletedChunk .cm-deletedText": { background: "var(--diff-removed-emphasis)" },
  "&.cm-merge-b .cm-changeGutter": { width: "14px", paddingLeft: "0" },
  "&.cm-merge-b .cm-changeGutter .cm-gutterElement": { textAlign: "center", fontWeight: "600" },
  "&.cm-merge-b .cm-changeGutter .cm-changedLineGutter, &.cm-merge-b .cm-changeGutter .cm-inlineChangedLineGutter": {
    background: "var(--diff-added)",
    color: "var(--diff-added-foreground)",
  },
  "&.cm-merge-b .cm-changeGutter .cm-changedLineGutter::after, &.cm-merge-b .cm-changeGutter .cm-inlineChangedLineGutter::after":
    { content: '"+"' },
  "&.cm-merge-b .cm-changeGutter .cm-deletedLineGutter": {
    background: "var(--diff-removed)",
    color: "var(--diff-removed-foreground)",
  },
  "&.cm-merge-b .cm-changeGutter .cm-deletedLineGutter::after": { content: '"−"' },
});

/**
 * Shows the agent's changes inside the editable document: lines that differ from `original` are
 * highlighted as added, removed lines appear as read-only blocks above where they were. The diff
 * follows edits; nothing is accepted or reverted from here. With `inlineDiffs`, a small change inside one
 * line is marked in that line instead of the old line showing as a block above it.
 */
export function diffView(original: string, keys: DiffKeys, inlineDiffs = false): Extension {
  return [
    unifiedMergeView({ original, mergeControls: false, gutter: true, allowInlineDiffs: inlineDiffs }),
    diffTheme,
    Prec.high(
      keymap.of([
        { key: keys.next, run: goToNextChunk },
        { key: keys.previous, run: goToPreviousChunk },
      ]),
    ),
  ];
}
