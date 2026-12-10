import { EditorView } from "@codemirror/view";

// Side-by-side colors from the `--diff-*` tokens: the left (old) side shows what was removed, the right (new) side
// what was added. Same specificity trick as `diffView.ts`: @codemirror/merge's own `&light` / `&dark` rules would win.
export const splitDiffTheme = EditorView.theme({
  "&.cm-merge-a .cm-changedLine, &.cm-merge-a .cm-deletedLine": { backgroundColor: "var(--diff-removed)" },
  "&.cm-merge-a .cm-line .cm-changedText, &.cm-merge-a .cm-deletedText": { background: "var(--diff-removed-emphasis)" },
  "&.cm-merge-b .cm-changedLine, &.cm-merge-b .cm-insertedLine": { backgroundColor: "var(--diff-added)" },
  "&.cm-merge-b .cm-line .cm-changedText, &.cm-merge-b .cm-insertedLine .cm-changedText": {
    background: "var(--diff-added-emphasis)",
  },
  "&.cm-merge-a .cm-changeGutter, &.cm-merge-b .cm-changeGutter": { width: "14px" },
});
